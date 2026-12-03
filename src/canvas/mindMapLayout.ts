import type { Vec } from './geometry'

/**
 * Tidy-tree layout for mind maps.
 *
 * Every node's subtree gets a "band" across the flow (a height in the horizontal layout, a width in
 * the vertical one): its own size, or the sum of its children's bands plus gaps, whichever is
 * bigger. Children are stacked inside their parent's band and the parent sits centered on them, so
 * branches never overlap and each parent lines up with the middle of its children.
 * Along the flow, a child starts a fixed gap after its parent ends.
 */

export type Orientation = 'horizontal' | 'vertical'

export interface LayoutNode {
  id: string
  children: string[]
  collapsed: boolean
  w: number
  h: number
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
  // `start` is where this node begins along the flow; `mid` is the center of its band across it.
  const place = (n: LayoutNode, start: number, mid: number) => {
    out.set(n.id, horizontal ? { x: start, y: mid - n.h / 2 } : { x: mid - n.w / 2, y: start })
    const kids = visibleChildren(n)
    const total = kids.reduce((sum, k) => sum + band.get(k.id)!, 0) + siblingGap * Math.max(0, kids.length - 1)
    let cursor = mid - total / 2
    for (const k of kids) {
      const b = band.get(k.id)!
      place(k, start + along(n) + levelGap, cursor + b / 2)
      cursor += b + siblingGap
    }
  }

  const root = nodes.get(rootId)!
  measure(root)
  place(root, horizontal ? rootPos.x : rootPos.y, horizontal ? rootPos.y + root.h / 2 : rootPos.x + root.w / 2)
  return out
}
