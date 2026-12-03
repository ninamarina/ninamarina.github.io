import type { Rect, Vec } from './geometry'

/**
 * Orthogonal connector shapes, chosen from a small set of candidates.
 *
 * A connector's anchors never move: if it leaves from the east side it always leaves from the east.
 * Only its *shape* adapts to where the two shapes are relative to each other. This keeps lines stable
 * while dragging (no jumping between sides) and is cheap enough to run every frame.
 *
 * The candidates are written once, for a connector leaving east. Every other case is rotated and/or
 * mirrored into that quadrant, solved there, and transformed back.
 */

export type Side = 'east' | 'south' | 'west' | 'north'

// Indexed so that a 90° clockwise turn is i + 1 (screen coordinates, y grows downward).
const SIDES: Side[] = ['east', 'south', 'west', 'north']

/** Room between a shape and the first or last bend. */
export const MARGIN = 24

/** The segment in the middle of a connector, which can slide within a range and snap to others'. */
export interface MidSegment {
  /** World axis the segment's position is measured on ('x' for a vertical segment). */
  axis: 'x' | 'y'
  value: number
  min: number
  max: number
}

export interface Route {
  points: Vec[]
  /** Which candidate was used, handy for tests and debugging. */
  shape: string
  mid: MidSegment | null
}

// --- The transform into and out of the "leaves east" quadrant ---

interface Frame {
  to(p: Vec): Vec
  from(p: Vec): Vec
}

const rot = (p: Vec): Vec => ({ x: -p.y, y: p.x }) // 90° clockwise: east -> south
const unrot = (p: Vec): Vec => ({ x: p.y, y: -p.x })

function frameFor(fromSide: Side, toSide: Side): { frame: Frame; toSide: Side } {
  const k = (4 - SIDES.indexOf(fromSide)) % 4
  let to = (SIDES.indexOf(toSide) + k) % 4
  // North and south are mirror images: solve "north" as "south" flipped vertically.
  const mirror = to === 3
  if (mirror) to = 1
  const frame: Frame = {
    to(p) {
      for (let i = 0; i < k; i++) p = rot(p)
      return mirror ? { x: p.x, y: -p.y } : p
    },
    from(p) {
      if (mirror) p = { x: p.x, y: -p.y }
      for (let i = 0; i < k; i++) p = unrot(p)
      return p
    },
  }
  return { frame, toSide: SIDES[to] }
}

function mapRect(r: Rect, f: (p: Vec) => Vec): Rect {
  const a = f({ x: r.x, y: r.y })
  const b = f({ x: r.x + r.w, y: r.y + r.h })
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
}

export function anchor(r: Rect, side: Side): Vec {
  switch (side) {
    case 'east':
      return { x: r.x + r.w, y: r.y + r.h / 2 }
    case 'west':
      return { x: r.x, y: r.y + r.h / 2 }
    case 'north':
      return { x: r.x + r.w / 2, y: r.y }
    case 'south':
      return { x: r.x + r.w / 2, y: r.y + r.h }
  }
}

// --- Candidates, in the canonical frame: A leaves from its east side ---

interface Canonical {
  shape: string
  points: Vec[]
  mid?: { axis: 'x' | 'y'; value: number; min: number; max: number }
}

const right = (r: Rect) => r.x + r.w
const bottom = (r: Rect) => r.y + r.h

/**
 * East → west. `mid` overrides the middle segment's position (it is clamped to what's valid).
 *  - "s":      the target is clear to the right; an S with two bends.
 *  - "step":   the target overlaps on x but there's a vertical gap; four bends through the gap.
 *  - "loop":   it overlaps on both axes; four bends around both shapes, on the shorter side.
 */
function eastToWest(A: Rect, B: Rect, mid?: number): Canonical {
  const m = MARGIN
  const P = anchor(A, 'east')
  const Q = anchor(B, 'west')

  if (Q.x - P.x >= m * 2) {
    const min = P.x + m, max = Q.x - m
    const x = clamp(mid ?? (P.x + Q.x) / 2, min, max)
    return { shape: 's', points: [P, { x, y: P.y }, { x, y: Q.y }, Q], mid: { axis: 'x', value: x, min, max } }
  }

  const below = B.y - bottom(A) >= m * 2
  const above = A.y - bottom(B) >= m * 2
  if (below || above) {
    const min = below ? bottom(A) + m : bottom(B) + m
    const max = below ? B.y - m : A.y - m
    const y = clamp(mid ?? (min + max) / 2, min, max)
    return {
      shape: 'step',
      points: [P, { x: P.x + m, y: P.y }, { x: P.x + m, y }, { x: Q.x - m, y }, { x: Q.x - m, y: Q.y }, Q],
      mid: { axis: 'y', value: y, min, max },
    }
  }

  const R = Math.max(right(A), right(B)) + m
  const L = Math.min(A.x, B.x) - m
  const yBelow = Math.max(bottom(A), bottom(B)) + m
  const yAbove = Math.min(A.y, B.y) - m
  const y = Math.abs(yBelow - P.y) + Math.abs(yBelow - Q.y) <= Math.abs(yAbove - P.y) + Math.abs(yAbove - Q.y) ? yBelow : yAbove
  return { shape: 'loop', points: [P, { x: R, y: P.y }, { x: R, y }, { x: L, y }, { x: L, y: Q.y }, Q] }
}

/**
 * East → south (entering the target from below, heading up).
 *  - "elbow":  the target is up and to the right; one bend.
 *  - "x-step": the target isn't to the right, but there's a gap above the source; three bends.
 *  - "y-step": the target isn't above, but there's a gap to the right; three bends, under the target.
 *  - "loop":   neither; three bends around both shapes.
 */
function eastToSouth(A: Rect, B: Rect, mid?: number): Canonical {
  const m = MARGIN
  const P = anchor(A, 'east')
  const Q = anchor(B, 'south')
  const xClear = Q.x >= P.x + m
  const yClear = P.y >= Q.y + m

  if (xClear && yClear) return { shape: 'elbow', points: [P, { x: Q.x, y: P.y }, Q] }

  if (!xClear && yClear && A.y - bottom(B) >= m * 2) {
    const min = bottom(B) + m, max = A.y - m
    const y = clamp(mid ?? (min + max) / 2, min, max)
    return {
      shape: 'x-step',
      points: [P, { x: P.x + m, y: P.y }, { x: P.x + m, y }, { x: Q.x, y }, Q],
      mid: { axis: 'y', value: y, min, max },
    }
  }

  if (xClear && !yClear && B.x - right(A) >= m * 2) {
    const min = right(A) + m, max = B.x - m
    const x = clamp(mid ?? (min + max) / 2, min, max)
    const y = bottom(B) + m
    return {
      shape: 'y-step',
      points: [P, { x, y: P.y }, { x, y }, { x: Q.x, y }, Q],
      mid: { axis: 'x', value: x, min, max },
    }
  }

  const R = Math.max(right(A), right(B)) + m
  const y = Math.max(bottom(A), bottom(B)) + m
  return { shape: 'loop', points: [P, { x: R, y: P.y }, { x: R, y }, { x: Q.x, y }, Q] }
}

/** East → east: a "C" around whichever shape reaches further right. */
function eastToEast(A: Rect, B: Rect): Canonical {
  const P = anchor(A, 'east')
  const Q = anchor(B, 'east')
  const x = Math.max(right(A), right(B)) + MARGIN
  return { shape: 'c', points: [P, { x, y: P.y }, { x, y: Q.y }, Q] }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * Routes a connector between fixed anchors. `midOverride` (a world coordinate on the mid segment's
 * axis) lets callers snap the middle segment to line up with other connectors.
 */
export function route(from: Rect, fromSide: Side, to: Rect, toSide: Side, midOverride?: number): Route {
  const { frame, toSide: canonicalTo } = frameFor(fromSide, toSide)
  const A = mapRect(from, frame.to)
  const B = mapRect(to, frame.to)

  // Express a world override on the canonical axis. The frames have no translation, so a value
  // maps through as a point with that coordinate on its axis.
  const probe = (c: Canonical | null) => {
    if (midOverride === undefined || !c?.mid) return undefined
    const worldAxis = midAxis(c, frame)
    const p = frame.to(worldAxis === 'x' ? { x: midOverride, y: 0 } : { x: 0, y: midOverride })
    return c.mid.axis === 'x' ? p.x : p.y
  }

  const solve = (mid?: number): Canonical =>
    canonicalTo === 'west' ? eastToWest(A, B, mid) : canonicalTo === 'south' ? eastToSouth(A, B, mid) : eastToEast(A, B)

  let c = solve()
  const override = probe(c)
  if (override !== undefined) c = solve(override)

  return {
    shape: c.shape,
    points: simplify(c.points.map(frame.from)),
    mid: c.mid ? toWorldMid(c, frame) : null,
  }
}

function midAxis(c: Canonical, frame: Frame): 'x' | 'y' {
  const unit = frame.from(c.mid!.axis === 'x' ? { x: 1, y: 0 } : { x: 0, y: 1 })
  return Math.abs(unit.x) > 0.5 ? 'x' : 'y'
}

function toWorldMid(c: Canonical, frame: Frame): MidSegment {
  const axis = midAxis(c, frame)
  const at = (v: number) => {
    const p = frame.from(c.mid!.axis === 'x' ? { x: v, y: 0 } : { x: 0, y: v })
    return axis === 'x' ? p.x : p.y
  }
  const a = at(c.mid!.min), b = at(c.mid!.max)
  return { axis, value: at(c.mid!.value), min: Math.min(a, b), max: Math.max(a, b) }
}

/** Drops repeated points and points in the middle of a straight run. */
function simplify(pts: Vec[]): Vec[] {
  const out: Vec[] = []
  const same = (a: number, b: number) => Math.abs(a - b) < 0.01
  for (const p of pts) {
    const a = out[out.length - 2]
    const b = out[out.length - 1]
    if (b && same(b.x, p.x) && same(b.y, p.y)) continue
    if (a && b && ((same(a.x, b.x) && same(b.x, p.x)) || (same(a.y, b.y) && same(b.y, p.y)))) out[out.length - 1] = p
    else out.push(p)
  }
  return out
}
