import { drawSelection, HOVER, SELECTION } from './draw'
import type { DrawEnv, Palette, Scene } from './engine'
import { contains, union, type Rect, type Vec } from './geometry'
import { layoutMindMap, type LayoutNode, type Orientation } from './mindMapLayout'

/**
 * Mind map scene: pill-shaped nodes in a tidy tree, joined by curved connectors colored per branch.
 *
 * Every change (adding, deleting, collapsing, moving a branch, switching layout) recomputes the
 * layout and the nodes *animate* to their new places, so the map visibly reorganizes itself.
 */

export interface MindNode extends LayoutNode {
  text: string
  parent: string | null
  /** For the root's children: their branch color, kept as branches are added, moved or deleted. */
  color?: number
}

export type MindHit =
  | { kind: 'node'; id: string }
  | { kind: 'add-child'; id: string; side?: 1 | -1 }
  | { kind: 'add-sibling'; id: string }
  | { kind: 'collapse'; id: string }
  | { kind: 'expand'; id: string }

const FONT = 'Inter, ui-sans-serif, system-ui, sans-serif'
const NODE = { font: 16, padX: 18, minW: 72, h: 40 }
const ROOT = { font: 20, padX: 24, minW: 120, h: 54 }
/** Branch colors, given to each of the root's children in turn. */
const BRANCH_LIGHT = ['#4a8c4f', '#b3261e', '#c2508a', '#2f6db5', '#c27c0e', '#7b52c7']
const BRANCH_DARK = ['#7cc47f', '#f07167', '#f08cc0', '#6ea8ff', '#f0b45a', '#b394f5']
/** Node positions ease toward their layout, closing ~63% of the distance every this many ms. */
const EASE_MS = 70
/** On-screen radius of the round buttons around a selected node. */
const BUTTON_R = 10
const ARROW = 9

export class MindMapScene implements Scene<MindHit> {
  nodes = new Map<string, MindNode>()
  rootId: string
  orientation: Orientation = 'horizontal'
  selected: string | null = null
  hovered: MindHit | null = null
  /** Notifies the host (React) that selection or content changed. */
  onChange?: () => void
  /** Asks the host to show a text editor over a node. */
  onEditRequest?: (id: string) => void

  private rootPos: Vec = { x: 0, y: 0 }
  private target = new Map<string, Vec>()
  private current = new Map<string, Vec>()
  private drag: {
    id: string
    offset: Vec
    moved: number
    dropTarget: string | null
    /** Which side of its parent the dragged node is on right now; its branch follows it live. */
    side: 1 | -1
    /** Where the branch's nodes sit in the layout, to mirror them from when it crosses over. */
    base: Map<string, Vec>
    /** What was selected before the press, to restore if it turns out to be a tap (`onDragCancel`). */
    wasSelected: string | null
  } | null = null
  private zoom = 1
  private measureCtx = document.createElement('canvas').getContext('2d')!
  private reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  private nextId = 1
  private nextColor = 0

  /** Set while the sample tree is being built, so first-level nodes get their colors. */
  private rootIdOrNull: string | null = null

  constructor(tree: SampleTree) {
    this.rootId = this.rootIdOrNull = `n${this.nextId}`
    this.addTree(tree, null)
    this.relayout(false)
  }

  // --- model ---

  private addTree(t: SampleTree, parent: string | null): string {
    const id = `n${this.nextId++}`
    const node: MindNode = { id, text: t.text, parent, children: [], collapsed: false, w: 0, h: 0 }
    this.nodes.set(id, node)
    this.measure(node)
    if (parent && parent === this.rootIdOrNull) node.color = this.nextColor++
    node.children = (t.children ?? []).map((c) => this.addTree(c, id))
    return id
  }

  private measure(n: MindNode) {
    const s = n.id === this.rootId || n.parent === null ? ROOT : NODE
    this.measureCtx.font = `500 ${s.font}px ${FONT}`
    n.w = Math.max(s.minW, Math.ceil(this.measureCtx.measureText(n.text || ' ').width) + s.padX * 2)
    n.h = s.h
  }

  /** Text widths change once the web font has loaded. */
  remeasure() {
    this.nodes.forEach((n) => this.measure(n))
    this.relayout(false)
  }

  private relayout(animate = true) {
    this.target = layoutMindMap(this.nodes, this.rootId, this.rootPos, this.orientation)
    for (const [id, p] of this.target) {
      // New or re-shown nodes grow out of their parent.
      if (!this.current.has(id)) {
        const parent = this.nodes.get(id)!.parent
        this.current.set(id, { ...(parent && this.current.get(parent) ? this.current.get(parent)! : p) })
      }
      if (!animate || this.reduceMotion) this.current.set(id, { ...p })
    }
    for (const id of [...this.current.keys()]) if (!this.target.has(id)) this.current.delete(id)
    this.onChange?.()
  }

  rect(id: string, which: 'current' | 'target' = 'current'): Rect {
    const n = this.nodes.get(id)!
    const p = (which === 'current' ? this.current : this.target).get(id) ?? { x: 0, y: 0 }
    const off = this.drag && this.isInSubtree(id, this.drag.id) ? this.drag.offset : { x: 0, y: 0 }
    return { x: p.x + off.x, y: p.y + off.y, w: n.w, h: n.h }
  }

  private isInSubtree(id: string, of: string): boolean {
    for (let n: string | null = id; n; n = this.nodes.get(n)!.parent) if (n === of) return true
    return false
  }

  private countDescendants(id: string): number {
    return this.nodes.get(id)!.children.reduce((sum, c) => sum + 1 + this.countDescendants(c), 0)
  }

  /** The root's child this node's branch hangs from (null for the root). */
  private branch(id: string): MindNode | null {
    let n = this.nodes.get(id)!
    if (!n.parent) return null
    while (n.parent !== this.rootId) n = this.nodes.get(n.parent!)!
    return n
  }

  /**
   * Which way this node's branch grows: 1 = right / down, -1 = left / up. A branch being dragged
   * grows toward the side of its parent it's on at the moment.
   */
  private dir(id: string): 1 | -1 {
    if (this.drag && this.drag.id !== this.rootId && this.isInSubtree(id, this.drag.id)) return this.drag.side
    return this.branch(id)?.side ?? 1
  }

  /** Along the flow, where a node's center is (x in the horizontal layout, y in the vertical one). */
  private alongCenter(r: Rect) {
    return this.orientation === 'horizontal' ? r.x + r.w / 2 : r.y + r.h / 2
  }

  private color(id: string, palette: Palette) {
    const b = this.branch(id)
    const colors = palette.dark ? BRANCH_DARK : BRANCH_LIGHT
    return b ? colors[(b.color ?? 0) % colors.length] : palette.fg
  }

  setText(id: string, text: string) {
    const n = this.nodes.get(id)!
    n.text = text
    this.measure(n)
    this.relayout()
  }

  /** `side` only matters when adding to the root: which side of it the new branch goes. */
  addChild(parentId: string, side: 1 | -1 = 1): string {
    const parent = this.nodes.get(parentId)!
    const id = `n${this.nextId++}`
    const node: MindNode = { id, text: 'New idea', parent: parentId, children: [], collapsed: false, w: 0, h: 0 }
    if (parentId === this.rootId) {
      node.side = side
      node.color = this.nextColor++
    }
    this.nodes.set(id, node)
    this.measure(node)
    parent.children.push(id)
    parent.collapsed = false
    this.selected = id
    this.relayout()
    return id
  }

  addSibling(id: string): string {
    const n = this.nodes.get(id)!
    if (!n.parent) return this.addChild(id)
    const parent = this.nodes.get(n.parent)!
    const newId = this.addChild(n.parent, n.side ?? 1)
    // Insert right after the current node rather than at the end.
    parent.children.splice(parent.children.indexOf(newId), 1)
    parent.children.splice(parent.children.indexOf(id) + 1, 0, newId)
    this.relayout()
    return newId
  }

  remove(id: string) {
    const n = this.nodes.get(id)!
    if (!n.parent) return // the root stays: deleting it would delete the whole map
    const parent = this.nodes.get(n.parent)!
    const index = parent.children.indexOf(id)
    parent.children.splice(index, 1)
    const drop = (x: string) => {
      this.nodes.get(x)!.children.forEach(drop)
      this.nodes.delete(x)
    }
    drop(id)
    // Select a neighbour, so you can keep deleting or editing from the keyboard.
    this.selected = parent.children[Math.min(index, parent.children.length - 1)] ?? parent.id
    this.relayout()
  }

  /** Collapsing is allowed below the first level only, as in production. */
  canCollapse(id: string) {
    const n = this.nodes.get(id)!
    return n.parent !== null && n.children.length > 0
  }

  setCollapsed(id: string, collapsed: boolean) {
    this.nodes.get(id)!.collapsed = collapsed
    this.relayout()
  }

  setOrientation(o: Orientation) {
    this.orientation = o
    this.relayout()
  }

  private reparent(id: string, newParent: string) {
    const n = this.nodes.get(id)!
    const old = this.nodes.get(n.parent!)!
    old.children.splice(old.children.indexOf(id), 1)
    const p = this.nodes.get(newParent)!
    p.children.push(id)
    p.collapsed = false
    n.parent = newParent
    if (newParent === this.rootId) n.color ??= this.nextColor++
  }

  /**
   * Puts a first-level branch on the side of the root where it was dropped, and in the order it was
   * dropped among the branches on that side.
   */
  private placeAroundRoot(id: string) {
    const h = this.orientation === 'horizontal'
    const center = (x: string) => {
      const r = this.rect(x)
      return h ? { along: r.x + r.w / 2, across: r.y + r.h / 2 } : { along: r.y + r.h / 2, across: r.x + r.w / 2 }
    }
    const root = this.nodes.get(this.rootId)!
    const n = this.nodes.get(id)!
    const side = center(id).along < center(this.rootId).along ? -1 : 1
    n.side = side
    root.children.splice(root.children.indexOf(id), 1)
    const across = center(id).across
    const sameSide = root.children.filter((c) => (this.nodes.get(c)!.side ?? 1) === side)
    const before = sameSide.find((c) => center(c).across > across)
    const index = before
      ? root.children.indexOf(before)
      : sameSide.length
        ? root.children.indexOf(sameSide[sameSide.length - 1]) + 1
        : root.children.length
    root.children.splice(index, 0, id)
  }

  // --- Scene ---

  tick(dt: number) {
    const t = 1 - Math.exp(-dt / EASE_MS)
    let moving = false
    for (const [id, to] of this.target) {
      const p = this.current.get(id)!
      const dx = to.x - p.x, dy = to.y - p.y
      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
        p.x = to.x
        p.y = to.y
        continue
      }
      p.x += dx * t
      p.y += dy * t
      moving = true
    }
    return moving
  }

  contentBounds() {
    return union([...this.target.keys()].map((id) => this.rect(id, 'target')))
  }

  /** Round buttons around the selected node, in world coordinates (sized for the screen). */
  private buttons(): { hit: MindHit; c: Vec }[] {
    const id = this.selected
    if (!id || !this.target.has(id) || this.drag) return []
    const n = this.nodes.get(id)!
    const r = this.rect(id)
    const k = 1 / this.zoom
    const h = this.orientation === 'horizontal'
    // Out along the flow: collapse "–" (when it has children and isn't the root), then "+".
    const step = (i: number, dir: 1 | -1) => this.outward(r, dir, 14 + i * 24)
    const out: { hit: MindHit; c: Vec }[] = []
    if (!n.parent) {
      // The root can grow either way.
      out.push({ hit: { kind: 'add-child', id, side: 1 }, c: step(0, 1) })
      out.push({ hit: { kind: 'add-child', id, side: -1 }, c: step(0, -1) })
      return out
    }
    const dir = this.dir(id)
    let i = 0
    if (this.canCollapse(id) && !n.collapsed) out.push({ hit: { kind: 'collapse', id }, c: step(i++, dir) })
    if (!n.collapsed) out.push({ hit: { kind: 'add-child', id }, c: step(i, dir) })
    // Siblings go across the flow: below in the horizontal layout, to the right in the vertical one.
    if (n.parent)
      out.push({
        hit: { kind: 'add-sibling', id },
        c: h ? { x: r.x + r.w / 2, y: r.y + r.h + 18 * k } : { x: r.x + r.w + 18 * k, y: r.y + r.h / 2 },
      })
    return out
  }

  /** A point `dist` screen pixels out from the middle of the node's side facing `dir`. */
  private outward(r: Rect, dir: 1 | -1, dist: number): Vec {
    const d = (dist / this.zoom) * dir
    return this.orientation === 'horizontal'
      ? { x: (dir === 1 ? r.x + r.w : r.x) + d, y: r.y + r.h / 2 }
      : { x: r.x + r.w / 2, y: (dir === 1 ? r.y + r.h : r.y) + d }
  }

  /** "+N" badges on collapsed nodes, shown whether or not they are selected. */
  private badges(): { hit: MindHit; c: Vec; count: number }[] {
    return [...this.target.keys()]
      .filter((id) => this.nodes.get(id)!.collapsed)
      .map((id) => {
        const c = this.outward(this.rect(id), this.dir(id), 14)
        return { hit: { kind: 'expand', id } as MindHit, c, count: this.countDescendants(id) }
      })
  }

  hitTest(p: Vec, zoom: number): MindHit | null {
    this.zoom = zoom
    const near = (c: Vec) => Math.hypot(p.x - c.x, p.y - c.y) <= (BUTTON_R + 2) / zoom
    for (const b of this.buttons()) if (near(b.c)) return b.hit
    for (const b of this.badges()) if (near(b.c)) return b.hit
    const ids = [...this.target.keys()].reverse()
    for (const id of ids) if (contains(this.rect(id), p)) return { kind: 'node', id }
    return null
  }

  cursor(hit: MindHit | null) {
    if (!hit) return 'grab'
    return hit.kind === 'node' ? 'move' : 'pointer'
  }

  onHover(hit: MindHit | null) {
    this.hovered = hit
  }

  onDragStart(hit: MindHit) {
    if (hit.kind !== 'node') return
    const wasSelected = this.selected
    this.selected = hit.id
    const base = new Map<string, Vec>()
    for (const [id, p] of this.target) if (this.isInSubtree(id, hit.id)) base.set(id, { ...p })
    const side = this.branch(hit.id)?.side ?? 1
    this.drag = { id: hit.id, offset: { x: 0, y: 0 }, moved: 0, dropTarget: null, side, base, wasSelected }
    this.onChange?.()
  }

  onDragMove(hit: MindHit, p: Vec, d: Vec) {
    const g = this.drag
    if (hit.kind !== 'node' || !g) return
    g.moved += Math.abs(d.x) + Math.abs(d.y)
    if (g.id === this.rootId) {
      // Dragging the root moves the whole map.
      this.rootPos = { x: this.rootPos.x + d.x, y: this.rootPos.y + d.y }
      for (const q of this.current.values()) {
        q.x += d.x
        q.y += d.y
      }
      this.target = layoutMindMap(this.nodes, this.rootId, this.rootPos, this.orientation)
      return
    }
    // Any other node carries its branch along; dropping it on another node moves the branch there.
    g.offset = { x: g.offset.x + d.x, y: g.offset.y + d.y }
    this.followSide(g)
    g.dropTarget = null
    for (const id of [...this.target.keys()].reverse()) {
      if (this.isInSubtree(id, g.id)) continue
      if (contains(this.rect(id), p)) {
        g.dropTarget = id
        break
      }
    }
  }

  /**
   * When the dragged node crosses to the other side of its parent, its whole branch flips over
   * with it, live: the children glide to their mirrored places and the connectors turn around.
   * On drop, the layout then settles everything for real.
   */
  private followSide(g: NonNullable<MindMapScene['drag']>) {
    const parent = this.nodes.get(g.id)!.parent!
    const side: 1 | -1 = this.alongCenter(this.rect(g.id)) >= this.alongCenter(this.rect(parent)) ? 1 : -1
    if (side === g.side) return
    g.side = side
    const original = this.branch(g.id)?.side ?? 1
    const h = this.orientation === 'horizontal'
    const self = this.nodes.get(g.id)!
    const own = g.base.get(g.id)!
    const mid = h ? own.x + self.w / 2 : own.y + self.h / 2
    for (const [id, p] of g.base) {
      if (id === g.id) continue
      const n = this.nodes.get(id)!
      // Mirror across the dragged node's center, along the flow.
      const flipped = h ? { x: 2 * mid - p.x - n.w, y: p.y } : { x: p.x, y: 2 * mid - p.y - n.h }
      this.target.set(id, side === original ? { ...p } : flipped)
    }
  }

  onDragEnd(hit: MindHit) {
    const g = this.drag
    this.drag = null
    const clicked = !g || g.moved * this.zoom < 4
    if (hit.kind !== 'node') {
      if (!clicked) return
      if (hit.kind === 'add-child') this.onEditRequest?.(this.addChild(hit.id, hit.side))
      else if (hit.kind === 'add-sibling') this.onEditRequest?.(this.addSibling(hit.id))
      else if (hit.kind === 'collapse') this.setCollapsed(hit.id, true)
      else if (hit.kind === 'expand') {
        this.selected = hit.id
        this.setCollapsed(hit.id, false)
      }
      return
    }
    if (!g || g.id === this.rootId) return this.onChange?.()
    // Keep the branch where it was dropped and let it glide to its new place.
    for (const id of this.current.keys()) {
      if (!this.isInSubtree(id, g.id)) continue
      const q = this.current.get(id)!
      q.x += g.offset.x
      q.y += g.offset.y
    }
    const n = this.nodes.get(g.id)!
    if (g.dropTarget && g.dropTarget !== n.parent) this.reparent(g.id, g.dropTarget)
    // A branch of the root, dropped on the root or on empty canvas, takes the side it was dropped on.
    if (n.parent === this.rootId && (!g.dropTarget || g.dropTarget === this.rootId)) this.placeAroundRoot(g.id)
    this.relayout()
  }

  onDragCancel() {
    if (this.drag) this.selected = this.drag.wasSelected
    this.drag = null
    this.onChange?.()
  }

  onDoubleClick(hit: MindHit) {
    if (hit.kind === 'node') {
      this.selected = hit.id
      this.onEditRequest?.(hit.id)
    }
  }

  onBackgroundClick() {
    this.selected = null
    this.onChange?.()
  }

  onKeyDown(e: KeyboardEvent): boolean {
    const id = this.selected
    if (!id || e.metaKey || e.ctrlKey || e.altKey) return false
    switch (e.key) {
      case 'Tab':
        if (e.shiftKey) return false
        this.onEditRequest?.(this.addChild(id))
        return true
      case 'Enter':
        this.onEditRequest?.(this.addSibling(id))
        return true
      case 'F2':
        this.onEditRequest?.(id)
        return true
      case 'Delete':
      case 'Backspace':
        this.remove(id)
        return true
      case 'Escape':
        // Deselecting gives Tab back to the page, so keyboard users are never trapped.
        this.selected = null
        this.onChange?.()
        return true
    }
    return false
  }

  // --- drawing ---

  draw(ctx: CanvasRenderingContext2D, { zoom, palette }: DrawEnv) {
    this.zoom = zoom
    const visible = [...this.target.keys()]
    const dragged = this.drag && this.drag.id !== this.rootId ? this.drag.id : null
    const inDrag = (id: string) => dragged !== null && this.isInSubtree(id, dragged)
    const layers = [visible.filter((id) => !inDrag(id)), visible.filter(inDrag)]

    for (const layer of layers) {
      for (const id of layer) {
        const n = this.nodes.get(id)!
        if (n.parent && this.target.has(n.parent)) this.drawConnector(ctx, n.parent, id, palette)
      }
      for (const id of layer) this.drawNode(ctx, id, palette)
    }

    // Where a dragged branch would land.
    if (this.drag?.dropTarget) {
      const r = this.rect(this.drag.dropTarget)
      ctx.strokeStyle = SELECTION
      ctx.lineWidth = 3 / zoom
      ctx.beginPath()
      ctx.roundRect(r.x - 3 / zoom, r.y - 3 / zoom, r.w + 6 / zoom, r.h + 6 / zoom, (r.h + 6 / zoom) / 2)
      ctx.stroke()
    }

    const hov = this.hovered?.kind === 'node' && this.hovered.id !== this.selected && !this.drag && this.target.has(this.hovered.id) ? this.hovered.id : null
    if (hov) {
      const r = this.rect(hov)
      ctx.strokeStyle = HOVER
      ctx.lineWidth = 1.5 / zoom
      ctx.beginPath()
      ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2)
      ctx.stroke()
    }

    for (const b of this.badges()) this.drawBadge(ctx, b.c, b.count, this.color(b.hit.id, palette), zoom)

    if (this.selected && this.target.has(this.selected)) {
      drawSelection(ctx, this.rect(this.selected), zoom)
      for (const b of this.buttons()) this.drawButton(ctx, b.hit, b.c, palette, zoom)
    }
  }

  private drawNode(ctx: CanvasRenderingContext2D, id: string, palette: Palette) {
    const n = this.nodes.get(id)!
    const r = this.rect(id)
    const root = !n.parent
    const s = root ? ROOT : NODE
    ctx.save()
    if (this.drag && this.isInSubtree(id, this.drag.id) && this.drag.id !== this.rootId) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.18)'
      ctx.shadowBlur = 16
      ctx.shadowOffsetY = 6
    }
    ctx.fillStyle = palette.dark ? '#1b1e2b' : '#ffffff'
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = root ? (palette.dark ? 'rgba(255,255,255,0.4)' : '#a3a3a3') : palette.dark ? 'rgba(255,255,255,0.18)' : '#d4d4d4'
    ctx.lineWidth = root ? 3 : 2
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2)
    ctx.stroke()

    ctx.fillStyle = palette.fg
    ctx.font = `500 ${s.font}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(n.text, r.x + r.w / 2, r.y + r.h / 2 + 1)
  }

  /** An S-curve from the parent's exit side to the child's entry side, ending in an arrowhead. */
  private drawConnector(ctx: CanvasRenderingContext2D, from: string, to: string, palette: Palette) {
    const a = this.rect(from)
    const b = this.rect(to)
    const h = this.orientation === 'horizontal'
    // Out of the parent's side facing the branch, into the child's side facing the parent. While a
    // branch is dragged, it faces whichever side of its parent it's on (see `followSide`).
    const fwd = this.dir(to) === 1
    const p0 = h ? { x: fwd ? a.x + a.w : a.x, y: a.y + a.h / 2 } : { x: a.x + a.w / 2, y: fwd ? a.y + a.h : a.y }
    const p3 = h ? { x: fwd ? b.x : b.x + b.w, y: b.y + b.h / 2 } : { x: b.x + b.w / 2, y: fwd ? b.y : b.y + b.h }
    // Control points halfway along the flow give the smooth "S"; it's straight when aligned.
    const m = h ? (p0.x + p3.x) / 2 : (p0.y + p3.y) / 2
    const c1 = h ? { x: m, y: p0.y } : { x: p0.x, y: m }
    const c2 = h ? { x: m, y: p3.y } : { x: p3.x, y: m }
    // Stop the curve at the arrowhead's base; the arrow points along the flow.
    const dir = h ? { x: Math.sign(p3.x - c2.x) || 1, y: 0 } : { x: 0, y: Math.sign(p3.y - c2.y) || 1 }
    const end = { x: p3.x - dir.x * ARROW, y: p3.y - dir.y * ARROW }
    const color = this.color(to, palette)

    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, end.x, end.y)
    ctx.stroke()

    const n = { x: -dir.y, y: dir.x }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(p3.x, p3.y)
    ctx.lineTo(end.x + n.x * ARROW * 0.55, end.y + n.y * ARROW * 0.55)
    ctx.lineTo(end.x - n.x * ARROW * 0.55, end.y - n.y * ARROW * 0.55)
    ctx.closePath()
    ctx.fill()
  }

  private drawButton(ctx: CanvasRenderingContext2D, hit: MindHit, c: Vec, palette: Palette, zoom: number) {
    const k = 1 / zoom
    const r = BUTTON_R * k
    const color = hit.kind === 'collapse' ? this.color(hit.id, palette) : SELECTION
    const hv = this.hovered
    const hovered =
      hv?.kind === hit.kind && hv.id === hit.id && (hv.kind !== 'add-child' || hit.kind !== 'add-child' || hv.side === hit.side)
    ctx.fillStyle = hovered ? color : palette.dark ? '#1b1e2b' : '#ffffff'
    ctx.strokeStyle = color
    ctx.lineWidth = 2 * k
    ctx.beginPath()
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    const ink = hovered ? '#ffffff' : color
    ctx.strokeStyle = ink
    ctx.lineWidth = 2 * k
    ctx.lineCap = 'round'
    ctx.beginPath()
    const s = r * 0.5
    if (hit.kind === 'collapse') {
      ctx.moveTo(c.x - s, c.y)
      ctx.lineTo(c.x + s, c.y)
    } else if (hit.kind === 'add-child') {
      ctx.moveTo(c.x - s, c.y)
      ctx.lineTo(c.x + s, c.y)
      ctx.moveTo(c.x, c.y - s)
      ctx.lineTo(c.x, c.y + s)
    } else {
      // Sibling: a little branch splitting in two.
      const h = this.orientation === 'horizontal'
      if (h) {
        ctx.moveTo(c.x - s, c.y - s * 0.6)
        ctx.lineTo(c.x + s, c.y - s * 0.6)
        ctx.moveTo(c.x - s * 0.2, c.y - s * 0.6)
        ctx.lineTo(c.x - s * 0.2, c.y + s * 0.6)
        ctx.lineTo(c.x + s, c.y + s * 0.6)
      } else {
        ctx.moveTo(c.x - s * 0.6, c.y - s)
        ctx.lineTo(c.x - s * 0.6, c.y + s)
        ctx.moveTo(c.x - s * 0.6, c.y - s * 0.2)
        ctx.lineTo(c.x + s * 0.6, c.y - s * 0.2)
        ctx.lineTo(c.x + s * 0.6, c.y + s)
      }
    }
    ctx.stroke()
  }

  private drawBadge(ctx: CanvasRenderingContext2D, c: Vec, count: number, color: string, zoom: number) {
    const k = 1 / zoom
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(c.x, c.y, BUTTON_R * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = `600 ${11 * k}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(count), c.x, c.y + 0.5 * k)
  }
}

export interface SampleTree {
  text: string
  children?: SampleTree[]
}

/** The sample map: a little meta, it plans this very site. */
export const sampleMindMap: SampleTree = {
  text: 'Portfolio site',
  children: [
    { text: 'Demos', children: [{ text: 'Canvas' }, { text: 'Mind maps' }] },
    { text: 'Content', children: [{ text: 'Case studies' }, { text: 'About me' }] },
    { text: 'Polish', children: [{ text: 'Dark mode' }, { text: 'Easter eggs 🐈' }] },
  ],
}
