import type { Vec } from './geometry'

/**
 * Tidy-tree layout for mind maps.
 *
 * Every node's subtree gets a "band" across the flow (a height in the horizontal layout, a width in
 * the vertical one): its own size, or the sum of its children's bands plus gaps, whichever is
 * bigger. Children are stacked inside their parent's band and the parent sits centered on them, so
 * branches never overlap and each parent lines up with the middle of its children.
 * Along the flow, a child starts a fixed gap after its parent ends.
 *
 * The root's children can hang on either side of it (`side`: 1 = right / below, -1 = left / above);
 * each side is stacked on its own, centered on the root, and everything below inherits its side.
 */

export type Orientation = 'horizontal' | 'vertical'

export interface LayoutNode {
  id: string
  children: string[]
  collapsed: boolean
  w: number
  h: number
  /** For the root's children: which side of the root the branch grows to. Defaults to 1. */
  side?: 1 | -1
}

export const LAYOUT = {
  /** Gap between a parent and its children, along the flow. */
  levelGap: { horizontal: 72, vertical: 56 },
  /** Gap between sibling subtrees, across the flow. */
  siblingGap: { horizontal: 16, vertical: 20 },
}

/** Top-left position of every visible node, with the root kept at `rootPos`. */
export function layoutMindMap(
  nodes: Map<string, LayoutNode>,
  rootId: string,
  rootPos: Vec,
  orientation: Orientation,
): Map<string, Vec> {
  const horizontal = orientation === 'horizontal'
  const levelGap = LAYOUT.levelGap[orientation]
  const siblingGap = LAYOUT.siblingGap[orientation]
  const across = (n: LayoutNode) => (horizontal ? n.h : n.w)
  const along = (n: LayoutNode) => (horizontal ? n.w : n.h)
  const visibleChildren = (n: LayoutNode) => (n.collapsed ? [] : n.children.map((id) => nodes.get(id)!))

  const band = new Map<string, number>()
  const measure = (n: LayoutNode): number => {
    const kids = visibleChildren(n)
    const kidsBand = kids.reduce((sum, k) => sum + measure(k), 0) + siblingGap * Math.max(0, kids.length - 1)
    const b = Math.max(across(n), kidsBand)
    band.set(n.id, b)
    return b
  }

  const out = new Map<string, Vec>()
  const at = (n: LayoutNode, start: number, mid: number): Vec =>
    horizontal ? { x: start, y: mid - n.h / 2 } : { x: mid - n.w / 2, y: start }

  // Stacks `kids` across the flow, centered on `mid`. `edge` is the side of their parent they grow
  // from, and `dir` which way they grow.
  const placeKids = (kids: LayoutNode[], edge: number, mid: number, dir: 1 | -1) => {
    const total = kids.reduce((sum, k) => sum + band.get(k.id)!, 0) + siblingGap * Math.max(0, kids.length - 1)
    let cursor = mid - total / 2
    for (const k of kids) {
      const b = band.get(k.id)!
      place(k, dir === 1 ? edge + levelGap : edge - levelGap, cursor + b / 2, dir)
      cursor += b + siblingGap
    }
  }
  // `edge` is the node's side nearest its parent.
  const place = (n: LayoutNode, edge: number, mid: number, dir: 1 | -1) => {
    const start = dir === 1 ? edge : edge - along(n)
    out.set(n.id, at(n, start, mid))
    placeKids(visibleChildren(n), dir === 1 ? start + along(n) : start, mid, dir)
  }

  const root = nodes.get(rootId)!
  measure(root)
  const start = horizontal ? rootPos.x : rootPos.y
  const mid = horizontal ? rootPos.y + root.h / 2 : rootPos.x + root.w / 2
  out.set(root.id, at(root, start, mid))
  const kids = visibleChildren(root)
  placeKids(kids.filter((k) => (k.side ?? 1) === 1), start + along(root), mid, 1)
  placeKids(kids.filter((k) => k.side === -1), start, mid, -1)
  return out
}
