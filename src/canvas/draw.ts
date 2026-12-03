import type { Rect } from './geometry'

// Drawing helpers shared by every scene, so selection and hover look the same everywhere.

export const SELECTION = '#3b82f6'
export const HOVER = '#93b4f8'

/** Blue selection box with corner handles; constant on-screen thickness regardless of zoom. */
export function drawSelection(ctx: CanvasRenderingContext2D, r: Rect, zoom: number) {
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
