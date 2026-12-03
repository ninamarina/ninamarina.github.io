import type { DrawEnv, Scene } from './engine'
import { contains, union, type Rect, type Vec } from './geometry'
import { routeOrthogonal, type Route, type RouteDebug } from './router'

export interface Sticky {
  id: string
  text: string
  color: string
  rect: Rect
}

export interface Connector {
  from: string
  to: string
}

const SELECTION = '#3b82f6'
const STICKY_TEXT = '#1c1917'
const CORNER = 10

/**
 * Stickies joined by smart orthogonal connectors. Every frame each connector is routed again,
 * so dragging a sticky into a line's way makes it step around it.
 */
export class ConnectorsScene implements Scene<string> {
  stickies: Sticky[]
  connectors: Connector[]
  selected: string | null = null
  dragging: string | null = null
  /** Draws the grid and padded obstacles the router searched, for the selected sticky's connectors. */
  showRouting = false
  onChange?: () => void

  constructor(stickies: Sticky[], connectors: Connector[]) {
    this.stickies = stickies
    this.connectors = connectors
  }

  private byId(id: string) {
    return this.stickies.find((s) => s.id === id)!
  }

  route(c: Connector, debug?: RouteDebug): Route {
    const obstacles = this.stickies.map((s) => s.rect)
    return routeOrthogonal(this.byId(c.from).rect, this.byId(c.to).rect, obstacles, {}, debug)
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

    if (this.showRouting) {
      // The selected sticky's connectors; otherwise one connector's grid is enough to get the idea.
      const attached = this.connectors.filter((c) => c.from === active || c.to === active)
      for (const c of attached.length ? attached : this.connectors.slice(0, 1)) {
        const debug = {} as RouteDebug
        this.route(c, debug)
        drawRoutingGrid(ctx, debug, zoom, palette.dark)
      }
    }

    for (const c of this.connectors) {
      const highlighted = active !== null && (c.from === active || c.to === active)
      drawConnector(ctx, this.route(c).points, highlighted ? SELECTION : palette.fg, highlighted ? 2.5 : 2)
    }

    for (const s of this.stickies) drawSticky(ctx, s, s.id === this.dragging)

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
  ctx.roundRect(x, y, w, h, 4)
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

function drawRoutingGrid(ctx: CanvasRenderingContext2D, d: RouteDebug, zoom: number, dark: boolean) {
  if (!d.xs?.length) return
  const px = 1 / zoom
  const x1 = d.xs[0], x2 = d.xs[d.xs.length - 1]
  const y1 = d.ys[0], y2 = d.ys[d.ys.length - 1]
  ctx.save()
  ctx.lineWidth = px
  ctx.strokeStyle = dark ? 'rgba(125, 211, 252, 0.22)' : 'rgba(2, 132, 199, 0.18)'
  ctx.beginPath()
  for (const x of d.xs) {
    ctx.moveTo(x, y1)
    ctx.lineTo(x, y2)
  }
  for (const y of d.ys) {
    ctx.moveTo(x1, y)
    ctx.lineTo(x2, y)
  }
  ctx.stroke()
  // The padded areas lines must stay out of.
  ctx.setLineDash([4 * px, 4 * px])
  ctx.strokeStyle = dark ? 'rgba(251, 113, 133, 0.6)' : 'rgba(225, 29, 72, 0.5)'
  ctx.fillStyle = dark ? 'rgba(251, 113, 133, 0.06)' : 'rgba(225, 29, 72, 0.05)'
  for (const b of d.blocked) {
    ctx.fillRect(b.x, b.y, b.w, b.h)
    ctx.strokeRect(b.x, b.y, b.w, b.h)
  }
  ctx.restore()
}

/**
 * The sample board: a tiny product flow, plus a loose sticky to drag into the lines' way.
 * In a portrait viewport (phones) the flow runs top to bottom, a bit tighter, so text stays legible.
 */
export function sampleBoard({ portrait = false } = {}) {
  const S = 140
  const step = portrait ? 200 : 260
  // [column along the flow, offset across it]
  const layout: [string, string, string, number, number][] = [
    ['brainstorm', 'Brainstorm', '#fcef87', 0, 110],
    ['research', 'Talk to users', '#bae6fd', 1, 0],
    ['sketch', 'Sketch flows', '#fbcfe8', 1, 230],
    ['prototype', 'Prototype', '#bbf7d0', 2, 110],
    ['ship', 'Ship it 🚀', '#fed7aa', 3, 110],
    ['loose', 'Drag me into a line’s way', '#fcef87', 2, 330],
  ]
  const stickies: Sticky[] = layout.map(([id, text, color, along, across]) => ({
    id,
    text,
    color,
    rect: portrait
      ? { x: id === 'loose' ? 330 : across, y: along * step + (id === 'loose' ? 60 : 0), w: S, h: S }
      : { x: along * step, y: across, w: S, h: S },
  }))
  const connectors: Connector[] = [
    { from: 'brainstorm', to: 'research' },
    { from: 'brainstorm', to: 'sketch' },
    { from: 'research', to: 'prototype' },
    { from: 'sketch', to: 'prototype' },
    { from: 'prototype', to: 'ship' },
  ]
  return { stickies, connectors }
}
