// Small 2D helpers shared by the canvas engine and its scenes. World units are CSS pixels at 100% zoom.

export interface Vec {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export const contains = (r: Rect, p: Vec) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h

/** Strictly inside (points on the edge don't count): routes are allowed to run along an obstacle's margin. */
export const strictlyInside = (r: Rect, p: Vec) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h

export const inflate = (r: Rect, by: number): Rect => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 })

export const center = (r: Rect): Vec => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

export function union(rects: Rect[]): Rect | null {
  if (!rects.length) return null
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
  for (const r of rects) {
    x1 = Math.min(x1, r.x)
    y1 = Math.min(y1, r.y)
    x2 = Math.max(x2, r.x + r.w)
    y2 = Math.max(y2, r.y + r.h)
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
