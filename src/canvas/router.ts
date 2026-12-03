import { inflate, strictlyInside, type Rect, type Vec } from './geometry'

/**
 * Orthogonal connector router that steers around obstacles.
 *
 * 1. Every obstacle is inflated by a margin, so lines keep some air around content.
 * 2. A sparse grid is built only from "interesting" coordinates: obstacle edges, the connector's
 *    possible exit points, and the midpoints between them (so lines run down the middle of gaps).
 * 3. Dijkstra searches that grid with a state of (node, heading). Moving costs its length and every
 *    turn adds a penalty, so the cheapest route is short *and* has few bends.
 * 4. All four sides of both shapes are tried in a single search (multi-source, multi-target), which is
 *    what makes the connector "smart": it picks whichever pair of sides gives the best route.
 */

export type Side = 'right' | 'bottom' | 'left' | 'top'

// Headings, indexed so that (d + 2) % 4 is the opposite one.
const DIRS: Vec[] = [
  { x: 1, y: 0 }, // 0 right
  { x: 0, y: 1 }, // 1 down
  { x: -1, y: 0 }, // 2 left
  { x: 0, y: -1 }, // 3 up
]
const SIDES: Side[] = ['right', 'bottom', 'left', 'top']

export interface RouteOptions {
  /** Air kept between lines and shapes. */
  margin?: number
  /** Extra cost of a turn, in world units: higher means straighter routes. */
  bendPenalty?: number
}

export interface Route {
  /** Polyline from the source's edge to the target's edge. */
  points: Vec[]
  fromSide: Side
  toSide: Side
}

/** Debug data so the demo can draw the grid the router searched. */
export interface RouteDebug {
  xs: number[]
  ys: number[]
  blocked: Rect[]
}

function port(r: Rect, side: Side): Vec {
  switch (side) {
    case 'right':
      return { x: r.x + r.w, y: r.y + r.h / 2 }
    case 'left':
      return { x: r.x, y: r.y + r.h / 2 }
    case 'top':
      return { x: r.x + r.w / 2, y: r.y }
    case 'bottom':
      return { x: r.x + r.w / 2, y: r.y + r.h }
  }
}

const stub = (r: Rect, side: Side, margin: number): Vec => {
  const p = port(r, side)
  const d = DIRS[SIDES.indexOf(side)]
  return { x: p.x + d.x * margin, y: p.y + d.y * margin }
}

/** Sorted unique values, with the midpoint of every gap added. */
function axis(values: number[]): number[] {
  const sorted = [...new Set(values.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b)
  const out: number[] = []
  for (let i = 0; i < sorted.length; i++) {
    out.push(sorted[i])
    if (i < sorted.length - 1) out.push((sorted[i] + sorted[i + 1]) / 2)
  }
  return out
}

/** A minimal binary heap keyed by cost. */
class Heap {
  private items: { cost: number; state: number }[] = []
  get size() {
    return this.items.length
  }
  push(cost: number, state: number) {
    const a = this.items
    a.push({ cost, state })
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].cost <= a[i].cost) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop() {
    const a = this.items
    const top = a[0]
    const last = a.pop()!
    if (a.length) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l].cost < a[m].cost) m = l
        if (r < a.length && a[r].cost < a[m].cost) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
}

export function routeOrthogonal(
  from: Rect,
  to: Rect,
  obstacles: Rect[],
  { margin = 18, bendPenalty = 60 }: RouteOptions = {},
  debug?: RouteDebug,
): Route {
  const blocked = obstacles.map((o) => inflate(o, margin))
  return search(from, to, blocked, margin, bendPenalty, debug) ?? // usual case
    search(from, to, [inflate(from, margin), inflate(to, margin)], margin, bendPenalty, debug) ?? // shapes overlap others
    fallback(from, to)
}

function search(from: Rect, to: Rect, blocked: Rect[], margin: number, bendPenalty: number, debug?: RouteDebug): Route | null {
  const starts = SIDES.map((s) => stub(from, s, margin))
  const goals = SIDES.map((s) => stub(to, s, margin))

  const all = [...blocked]
  const bounds = blocked.concat([from, to].map((r) => inflate(r, margin * 3)))
  const xs = axis([
    ...all.flatMap((r) => [r.x, r.x + r.w]),
    ...starts.map((p) => p.x),
    ...goals.map((p) => p.x),
    Math.min(...bounds.map((r) => r.x)),
    Math.max(...bounds.map((r) => r.x + r.w)),
  ])
  const ys = axis([
    ...all.flatMap((r) => [r.y, r.y + r.h]),
    ...starts.map((p) => p.y),
    ...goals.map((p) => p.y),
    Math.min(...bounds.map((r) => r.y)),
    Math.max(...bounds.map((r) => r.y + r.h)),
  ])
  if (debug) Object.assign(debug, { xs, ys, blocked })

  // Lines that run along an obstacle's margin cost a bit more, so routes prefer the middle of a gap.
  const edgeX = new Set(blocked.flatMap((r) => [r.x, r.x + r.w].map((v) => Math.round(v * 100) / 100)))
  const edgeY = new Set(blocked.flatMap((r) => [r.y, r.y + r.h].map((v) => Math.round(v * 100) / 100)))

  const nx = xs.length
  const ny = ys.length
  const nodeFree = new Uint8Array(nx * ny)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) nodeFree[j * nx + i] = blocked.some((b) => strictlyInside(b, { x: xs[i], y: ys[j] })) ? 0 : 1

  const index = (p: Vec) => {
    const i = xs.indexOf(Math.round(p.x * 100) / 100)
    const j = ys.indexOf(Math.round(p.y * 100) / 100)
    return i < 0 || j < 0 ? -1 : j * nx + i
  }

  // State = node * 4 + heading.
  const dist = new Float64Array(nx * ny * 4).fill(Infinity)
  const prev = new Int32Array(nx * ny * 4).fill(-1)
  const heap = new Heap()

  starts.forEach((p, s) => {
    const n = index(p)
    if (n < 0 || !nodeFree[n]) return
    const state = n * 4 + s // leaving the shape heading out of its side
    dist[state] = 0
    heap.push(0, state)
  })

  // Goal: arrive at a target stub heading into the target. Turning on the stub costs a bend.
  const goalOf = new Map<number, number>()
  goals.forEach((p, s) => {
    const n = index(p)
    if (n >= 0 && nodeFree[n]) goalOf.set(n, (s + 2) % 4)
  })

  let best = Infinity
  let bestState = -1
  while (heap.size) {
    const { cost, state } = heap.pop()
    if (cost > dist[state] || cost >= best) continue
    const n = state >> 2
    const d = state & 3
    const into = goalOf.get(n)
    if (into !== undefined && d !== (into + 2) % 4) {
      const total = cost + (d === into ? 0 : bendPenalty)
      if (total < best) {
        best = total
        bestState = state
      }
    }
    const i = n % nx
    const j = (n / nx) | 0
    for (let nd = 0; nd < 4; nd++) {
      if (nd === (d + 2) % 4) continue // no U-turns
      const ni = i + DIRS[nd].x
      const nj = j + DIRS[nd].y
      if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue
      const m = nj * nx + ni
      if (!nodeFree[m]) continue
      // Grid lines include every obstacle edge, so an edge is blocked iff its midpoint is inside one.
      const mid = { x: (xs[i] + xs[ni]) / 2, y: (ys[j] + ys[nj]) / 2 }
      if (blocked.some((b) => strictlyInside(b, mid))) continue
      const len = Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j])
      const hugging = DIRS[nd].y === 0 ? edgeY.has(ys[j]) : edgeX.has(xs[i])
      const c = cost + len * (hugging ? 1.15 : 1) + (nd === d ? 0 : bendPenalty)
      const ns = m * 4 + nd
      if (c < dist[ns]) {
        dist[ns] = c
        prev[ns] = state
        heap.push(c, ns)
      }
    }
  }
  if (bestState < 0) return null

  const states: number[] = []
  for (let s = bestState; s >= 0; s = prev[s]) states.push(s)
  states.reverse()
  const nodes = states.map((s) => s >> 2)
  // A start state's heading is the side it leaves from; the goal's side is the one whose stub we reached.
  const fs = SIDES[states[0] & 3]
  const ts = SIDES[(goalOf.get(nodes[nodes.length - 1])! + 2) % 4]

  const pts: Vec[] = [port(from, fs), ...nodes.map((n) => ({ x: xs[n % nx], y: ys[(n / nx) | 0] })), port(to, ts)]
  return { points: simplify(pts), fromSide: fs, toSide: ts }
}

/** Drops points that sit in the middle of a straight run. */
function simplify(pts: Vec[]): Vec[] {
  const out: Vec[] = []
  for (const p of pts) {
    const a = out[out.length - 2]
    const b = out[out.length - 1]
    if (b && Math.abs(b.x - p.x) < 0.01 && Math.abs(b.y - p.y) < 0.01) continue
    if (a && b && ((Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - p.x) < 0.01) || (Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - p.y) < 0.01)))
      out[out.length - 1] = p
    else out.push(p)
  }
  return out
}

/** Last resort, when shapes overlap so much nothing fits: a simple elbow. */
function fallback(from: Rect, to: Rect): Route {
  const a = port(from, 'right')
  const b = port(to, 'left')
  const mx = (a.x + b.x) / 2
  return { points: simplify([a, { x: mx, y: a.y }, { x: mx, y: b.y }, b]), fromSide: 'right', toSide: 'left' }
}
