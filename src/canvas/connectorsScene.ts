import type { DrawEnv, Scene } from './engine'
import { contains, union, type Rect, type Vec } from './geometry'
import { anchor, route, type Route, type Side } from './router'

export interface Sticky {
  id: string
  text: string
  color: string
  rect: Rect
}

export interface Connector {
  from: string
  fromSide: Side
  to: string
  toSide: Side
}

const SELECTION = '#3b82f6'
const HOVER = '#93b4f8'
const STICKY_TEXT = '#1c1917'
const STICKY_RADIUS = 4
const CORNER = 10
/** Middle segments this close (in world units) to another connector's line up with it. */
const SNAP = 12

/**
 * Stickies joined by smart orthogonal connectors. Anchors are fixed; while dragging, each connector
 * picks the candidate shape that fits where its two stickies are, and middle segments snap so that
 * fan-outs and fan-ins share one clean "bus" line.
 */
export class ConnectorsScene implements Scene<string> {
  stickies: Sticky[]
  connectors: Connector[]
  selected: string | null = null
  dragging: string | null = null
  hovered: string | null = null
  onChange?: () => void

  constructor(stickies: Sticky[], connectors: Connector[]) {
    this.stickies = stickies
    this.connectors = connectors
  }

  private byId(id: string) {
    return this.stickies.find((s) => s.id === id)!
  }

  /** Routes every connector, then snaps middle segments together. */
  routes(): Route[] {
    const plain = this.connectors.map((c) => route(this.byId(c.from).rect, c.fromSide, this.byId(c.to).rect, c.toSide))
    const snapped: (number | undefined)[] = plain.map(() => undefined)
    const fits = (i: number, v: number) => {
      const m = plain[i].mid
      return !!m && v >= m.min - 0.01 && v <= m.max + 0.01
    }

    // Fan-out / fan-in: connectors sharing an anchor share the middle line closest to that anchor,
    // which turns "one sticky to many" into a single trunk with branches.
    const share = (end: 'from' | 'to') => {
      const groups = new Map<string, number[]>()
      this.connectors.forEach((c, i) => {
        if (!plain[i].mid || snapped[i] !== undefined) return
        const key = end === 'from' ? `${c.from}:${c.fromSide}` : `${c.to}:${c.toSide}`
        groups.set(key, [...(groups.get(key) ?? []), i])
      })
      for (const members of groups.values()) {
        if (members.length < 2) continue
        const c = this.connectors[members[0]]
        const a = end === 'from' ? anchor(this.byId(c.from).rect, c.fromSide) : anchor(this.byId(c.to).rect, c.toSide)
        const axis = plain[members[0]].mid!.axis
        const same = members.filter((i) => plain[i].mid!.axis === axis)
        const v = same.map((i) => plain[i].mid!.value).sort((p, q) => Math.abs(p - a[axis]) - Math.abs(q - a[axis]))[0]
        for (const i of same) if (fits(i, v)) snapped[i] = v
      }
    }
    share('from')
    share('to')

    // Any other middle segment snaps to a nearby one, so separate connectors line up too.
    plain.forEach((r, i) => {
      if (!r.mid || snapped[i] !== undefined) return
      let best: number | undefined
      plain.forEach((o, j) => {
        if (i === j || !o.mid || o.mid.axis !== r.mid!.axis) return
        const v = snapped[j] ?? o.mid.value
        if (Math.abs(v - r.mid!.value) <= SNAP && fits(i, v) && (best === undefined || Math.abs(v - r.mid!.value) < Math.abs(best - r.mid!.value))) best = v
      })
      if (best !== undefined) snapped[i] = best
    })

    return this.connectors.map((c, i) =>
      snapped[i] === undefined ? plain[i] : route(this.byId(c.from).rect, c.fromSide, this.byId(c.to).rect, c.toSide, snapped[i]),
    )
  }

  hitTest(p: Vec) {
    for (let i = this.stickies.length - 1; i >= 0; i--) if (contains(this.stickies[i].rect, p)) return this.stickies[i].id
    return null
  }

  onDragStart(id: string) {
    this.selected = id
    this.dragging = id
    // Bring to front, like on a real canvas.
    const i = this.stickies.findIndex((s) => s.id === id)
    this.stickies.push(...this.stickies.splice(i, 1))
    this.onChange?.()
  }

  onDragMove(id: string, _p: Vec, d: Vec) {
    const r = this.byId(id).rect
    r.x += d.x
    r.y += d.y
  }

  onDragEnd() {
    this.dragging = null
    this.onChange?.()
  }

  onHover(id: string | null) {
    this.hovered = id
  }

  onBackgroundClick() {
    this.selected = null
    this.onChange?.()
  }

  cursor(hit: string | null) {
    return hit ? 'move' : 'grab'
  }

  contentBounds() {
    return union(this.stickies.map((s) => s.rect))
  }

  draw(ctx: CanvasRenderingContext2D, { zoom, palette }: DrawEnv) {
    const active = this.dragging ?? this.selected
    const routes = this.routes()
    this.connectors.forEach((c, i) => {
      const highlighted = active !== null && (c.from === active || c.to === active)
      drawConnector(ctx, routes[i].points, highlighted ? SELECTION : palette.fg, highlighted ? 2.5 : 2)
    })

    for (const s of this.stickies) drawSticky(ctx, s, s.id === this.dragging)

    // Hover outline hugs the sticky; the selected or dragged one already has the selection box.
    const hov = this.hovered && this.hovered !== this.selected && !this.dragging && this.stickies.find((s) => s.id === this.hovered)
    if (hov) drawHover(ctx, hov.rect, zoom)

    const sel = this.selected && this.byId(this.selected)
    if (sel) drawSelection(ctx, sel.rect, zoom)
  }
}

function drawSticky(ctx: CanvasRenderingContext2D, s: Sticky, lifted: boolean) {
  const { x, y, w, h } = s.rect
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)'
  ctx.shadowBlur = lifted ? 18 : 6
  ctx.shadowOffsetY = lifted ? 8 : 2
  ctx.fillStyle = s.color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, STICKY_RADIUS)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = STICKY_TEXT
  ctx.font = '500 17px Inter, ui-sans-serif, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = wrap(ctx, s.text, w - 24)
  const lh = 22
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh))
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > max) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function drawConnector(ctx: CanvasRenderingContext2D, pts: Vec[], color: string, width: number) {
  if (pts.length < 2) return
  const end = pts[pts.length - 1]
  const before = pts[pts.length - 2]
  const len = Math.hypot(end.x - before.x, end.y - before.y) || 1
  const dir = { x: (end.x - before.x) / len, y: (end.y - before.y) / len }
  const arrow = 10
  // Stop the line where the arrowhead starts so its tip stays sharp.
  const tip = { x: end.x - dir.x * Math.min(arrow, len), y: end.y - dir.y * Math.min(arrow, len) }
  const path = [...pts.slice(0, -1), tip]

  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(path[0].x, path[0].y)
  for (let i = 1; i < path.length - 1; i++) {
    // Rounded corners, never bigger than half of either neighbouring segment.
    const a = path[i - 1], b = path[i], c = path[i + 1]
    const r = Math.min(CORNER, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.hypot(c.x - b.x, c.y - b.y) / 2)
    ctx.arcTo(b.x, b.y, c.x, c.y, r)
  }
  ctx.lineTo(tip.x, tip.y)
  ctx.stroke()

  const n = { x: -dir.y, y: dir.x }
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(end.x, end.y)
  ctx.lineTo(end.x - dir.x * arrow + n.x * arrow * 0.55, end.y - dir.y * arrow + n.y * arrow * 0.55)
  ctx.lineTo(end.x - dir.x * arrow - n.x * arrow * 0.55, end.y - dir.y * arrow - n.y * arrow * 0.55)
  ctx.closePath()
  ctx.fill()
}

function drawHover(ctx: CanvasRenderingContext2D, r: Rect, zoom: number) {
  // Same rounded shape as the sticky, constant thickness on screen.
  ctx.strokeStyle = HOVER
  ctx.lineWidth = 1.5 / zoom
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.w, r.h, STICKY_RADIUS)
  ctx.stroke()
}

function drawSelection(ctx: CanvasRenderingContext2D, r: Rect, zoom: number) {
  // Constant on-screen thickness regardless of zoom.
  const px = 1 / zoom
  const pad = 4 * px
  ctx.strokeStyle = SELECTION
  ctx.lineWidth = 2 * px
  ctx.strokeRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2)
  const hs = 9 * px
  ctx.fillStyle = '#fff'
  for (const [cx, cy] of [
    [r.x - pad, r.y - pad],
    [r.x + r.w + pad, r.y - pad],
    [r.x - pad, r.y + r.h + pad],
    [r.x + r.w + pad, r.y + r.h + pad],
  ]) {
    ctx.beginPath()
    ctx.roundRect(cx - hs / 2, cy - hs / 2, hs, hs, 2 * px)
    ctx.fill()
    ctx.stroke()
  }
}

/**
 * The sample board: one goal fanning out to four ideas, which fan back in to a prototype that ships.
 * It shows off fan-out and fan-in buses and the different shapes as you drag things around.
 * In a portrait viewport (phones) the whole thing is transposed to run top to bottom.
 */
export function sampleBoard({ portrait = false } = {}) {
  const S = 130
  const col = 250
  const row = 150
  const stickies: Sticky[] = [
    { id: 'goal', text: 'Improve onboarding', color: '#b6e88f', col: 0, row: 1.5 },
    { id: 'users', text: 'Talk to users', color: '#bae6fd', col: 1, row: 0 },
    { id: 'funnel', text: 'Audit the funnel', color: '#bae6fd', col: 1, row: 1 },
    { id: 'sketch', text: 'Sketch flows', color: '#fbcfe8', col: 1, row: 2 },
    { id: 'bench', text: 'Benchmark', color: '#fbcfe8', col: 1, row: 3 },
    { id: 'proto', text: 'Prototype', color: '#fcef87', col: 2, row: 1.5 },
    { id: 'ship', text: 'Ship it 🚀', color: '#fed7aa', col: 3, row: 0.4 },
    { id: 'measure', text: 'Measure', color: '#fed7aa', col: 3, row: 2.6 },
  ].map(({ id, text, color, col: c, row: r }) => {
    const along = c * col
    const across = r * row
    return { id, text, color, rect: portrait ? { x: across, y: along, w: S, h: S } : { x: along, y: across, w: S, h: S } }
  })

  const link = (from: string, fromSide: Side, to: string, toSide: Side): Connector => ({ from, fromSide, to, toSide })
  const connectors: Connector[] = [
    ...['users', 'funnel', 'sketch', 'bench'].flatMap((id) => [link('goal', 'east', id, 'west'), link(id, 'east', 'proto', 'west')]),
    link('proto', 'east', 'ship', 'south'),
    link('proto', 'east', 'measure', 'north'),
  ]
  // Transposing the board swaps east/south and west/north.
  const swap: Record<Side, Side> = { east: 'south', south: 'east', west: 'north', north: 'west' }
  return {
    stickies,
    connectors: portrait ? connectors.map((c) => ({ ...c, fromSide: swap[c.fromSide], toSide: swap[c.toSide] })) : connectors,
  }
}
