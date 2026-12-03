import { clamp, type Rect, type Vec } from './geometry'

/** Colors read from the site's theme tokens, so the canvas follows light/dark mode. */
export interface Palette {
  surface: string
  dot: string
  fg: string
  muted: string
  line: string
  dark: boolean
}

export interface DrawEnv {
  zoom: number
  palette: Palette
}

/**
 * What a scene plugs into the engine. The engine owns the camera, input and the render loop;
 * the scene owns its content, how it's drawn, and what dragging it means.
 */
export interface Scene<Hit = unknown> {
  draw(ctx: CanvasRenderingContext2D, env: DrawEnv): void
  /** Topmost draggable thing under a world point, or null for empty canvas (which pans). */
  hitTest(p: Vec, zoom: number): Hit | null
  onDragStart?(hit: Hit, p: Vec): void
  onDragMove?(hit: Hit, p: Vec, delta: Vec): void
  onDragEnd?(hit: Hit): void
  /**
   * A press that turned out to be a tap, when the host handles taps itself (`onTap`): undo whatever
   * `onDragStart` did. Falls back to `onDragEnd`.
   */
  onDragCancel?(hit: Hit): void
  /** A click or tap on empty canvas. */
  onBackgroundClick?(): void
  /** What the pointer is over while no button is pressed (null when over nothing or outside). */
  onHover?(hit: Hit | null): void
  /** A double click (or double tap) on something hit-testable. */
  onDoubleClick?(hit: Hit, p: Vec): void
  /** Keys pressed while the canvas has focus. Return true if handled (the engine then skips its own). */
  onKeyDown?(e: KeyboardEvent): boolean
  /**
   * Advances the scene's own animations by `dt` ms before each frame is drawn.
   * Return true while still animating, so the engine keeps drawing frames.
   */
  tick?(dt: number): boolean
  cursor?(hit: Hit | null): string
  contentBounds(): Rect | null
}

export interface EngineOptions {
  minZoom?: number
  maxZoom?: number
  /** Space kept around content when fitting it in view, in screen pixels. */
  fitPadding?: number
  /** Extra space kept free at the bottom when fitting (e.g. for a footer over the canvas), in screen pixels. */
  fitBottomInset?: number
  /** A fixed zoom to use when fitting, instead of the one that fits everything (content is still centered). */
  fitZoom?: number
  onZoomChange?: (zoom: number) => void
  /** Any change of zoom or pan (e.g. to keep HTML overlays in place). */
  onViewChange?: () => void
  /**
   * 'scroll': any scroll zooms (a full-screen or focused canvas).
   * 'modifier': only ⌘/Ctrl + scroll or a trackpad pinch zooms; a plain scroll is left to the page,
   * so a canvas embedded in a page never traps someone scrolling past it.
   */
  wheelZoom?: 'scroll' | 'modifier'
  /** Called when a plain scroll was left to the page in 'modifier' mode (to show a hint). */
  onScrollPassThrough?: () => void
  /**
   * Takes over plain clicks and taps (no drag) anywhere on the canvas, instead of the scene
   * selecting or pressing things. Drags, pans and double clicks still go to the scene.
   */
  onTap?: () => void
}

/**
 * The background dot grid lives in world space, so dots and gaps scale with the zoom like any other
 * content. Zoomed far out it would turn into noise, so it fades out and isn't drawn below 40%.
 */
const GRID = {
  spacing: 24,
  /** Dot diameter in world units (8px on screen at 400%). */
  dotSize: 2,
  hiddenBelow: 0.4,
  /** Fades in between `hiddenBelow` and this zoom instead of popping in. */
  fullFrom: 0.5,
}

/**
 * Accelerated wheel zoom. A short scroll or pinch zooms gently for precision; keep going and it
 * speeds up exponentially, so one continuous gesture can go from the whole board to a single sticky.
 */
const WHEEL_ZOOM = {
  /** Zoom per pixel of scroll, in log space (a mouse notch is ~100px; a trackpad pinch sends small deltas). */
  mouseSensitivity: 0.0015,
  pinchSensitivity: 0.01,
  /** Events closer together than this belong to the same gesture. */
  gestureGapMs: 120,
  /** How much (unaccelerated) zoom it takes for the speed to grow by e (~2.7×). */
  ramp: 1,
  /** Top speed, as a multiple of the base speed. */
  maxBoost: 4,
  /**
   * Scrolling sets a target zoom; the camera eases toward it, closing ~63% of the remaining
   * distance every this many ms, so even a single wheel notch is a visible, smooth transition.
   */
  easeMs: 90,
}

export class CanvasEngine<Hit = unknown> {
  private ctx: CanvasRenderingContext2D
  /** screen = world * zoom + offset (in CSS pixels). */
  private zoom = 1
  private offset: Vec = { x: 0, y: 0 }
  private size = { w: 0, h: 0 }
  private dpr = 1
  private palette!: Palette
  private frame = 0
  private tween = 0
  private fitted = false
  /** Until the user pans or zooms, resizing keeps everything fitted in view. */
  private userMoved = false
  private pointers = new Map<number, Vec>()
  /** The wheel gesture in progress: how far it has zoomed (unaccelerated, log space) and when it last moved. */
  private wheel = { travelled: 0, last: 0, direction: 0 }
  /** Smooth zoom in progress: where it's heading, around which screen point, and its frame handle. */
  private smooth = { target: 0, at: { x: 0, y: 0 } as Vec, frame: 0, last: 0 }
  private gesture:
    | { kind: 'pan'; last: Vec; moved: number }
    | { kind: 'drag'; hit: Hit; last: Vec; moved: number }
    | { kind: 'pinch'; dist: number; mid: Vec }
    | null = null
  private cleanup: (() => void)[] = []
  private frameListeners = new Set<() => void>()
  private readonly minZoom: number
  private readonly maxZoom: number
  private readonly fitPadding: number
  private readonly fitBottomInset: number
  private readonly fitZoom?: number
  private readonly onZoomChange?: (zoom: number) => void
  private readonly onViewChange?: () => void
  private lastFrame = 0
  private readonly wheelZoom: 'scroll' | 'modifier'
  private readonly onScrollPassThrough?: () => void
  private readonly onTap?: () => void

  private canvas: HTMLCanvasElement
  private scene: Scene<Hit>

  constructor(
    canvas: HTMLCanvasElement,
    scene: Scene<Hit>,
    { minZoom = 0.06, maxZoom = 4, fitPadding = 40, fitBottomInset = 0, fitZoom, onZoomChange, onViewChange, wheelZoom = 'scroll', onScrollPassThrough, onTap }: EngineOptions = {},
  ) {
    this.canvas = canvas
    this.scene = scene
    this.ctx = canvas.getContext('2d')!
    this.minZoom = minZoom
    this.maxZoom = maxZoom
    this.fitPadding = fitPadding
    this.fitBottomInset = fitBottomInset
    this.fitZoom = fitZoom
    this.onZoomChange = onZoomChange
    this.onViewChange = onViewChange
    this.wheelZoom = wheelZoom
    this.onScrollPassThrough = onScrollPassThrough
    this.onTap = onTap
    this.readPalette()

    const ro = new ResizeObserver(() => this.resize())
    ro.observe(canvas)
    this.cleanup.push(() => ro.disconnect())

    // Re-read colors when the theme toggles (a class on <html>).
    const mo = new MutationObserver(() => {
      this.readPalette()
      this.render()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    this.cleanup.push(() => mo.disconnect())

    this.listen('pointerdown', this.onPointerDown)
    this.listen('pointermove', this.onPointerMove)
    this.listen('pointerup', this.onPointerUp)
    this.listen('pointercancel', this.onPointerUp)
    this.listen('lostpointercapture', this.onPointerUp)
    this.listen('pointerleave', this.onPointerLeave)
    this.listen('wheel', this.onWheel, { passive: false })
    this.listen('keydown', this.onKeyDown)
    this.listen('dblclick', this.onDoubleClick)
    this.resize()
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    cancelAnimationFrame(this.tween)
    this.stopSmoothZoom()
    this.cleanup.forEach((f) => f())
  }

  /** Redraw on the next animation frame (coalesced). */
  render = () => {
    if (this.frame) return
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0
      // Scene animations advance by real elapsed time (capped, so a backgrounded tab doesn't jump).
      const dt = this.lastFrame ? Math.min(64, now - this.lastFrame) : 16
      const animating = this.scene.tick?.(dt) ?? false
      this.lastFrame = animating ? now : 0
      this.draw()
      if (animating) this.render()
    })
  }

  getZoom() {
    return this.zoom
  }

  /** Gives keyboard focus back to the canvas (e.g. after editing text in an overlay). */
  focus() {
    this.canvas.focus({ preventScroll: true })
  }

  /**
   * Runs `fn` after every drawn frame, so HTML overlays can follow the canvas exactly (pans, zooms
   * and scene animations included). Returns the unsubscribe function.
   */
  onFrame(fn: () => void) {
    this.frameListeners.add(fn)
    return () => void this.frameListeners.delete(fn)
  }

  /** World point → CSS pixels relative to the canvas (for positioning HTML overlays). */
  worldToScreen(p: Vec): Vec {
    return { x: p.x * this.zoom + this.offset.x, y: p.y * this.zoom + this.offset.y }
  }

  /** Zooms right away (used by touch pinch, which must follow the fingers exactly). */
  zoomBy(factor: number, around?: Vec) {
    this.userMoved = true
    this.zoomAround(clamp(this.zoom * factor, this.minZoom, this.maxZoom), around ?? this.center())
  }

  /**
   * Zooms with an eased transition (wheel, buttons, keyboard). Calls that arrive mid-transition
   * build on the target rather than the current zoom, so fast scrolling never loses ground.
   */
  zoomSmoothly(factor: number, around?: Vec) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.zoomBy(factor, around)
    this.userMoved = true
    const s = this.smooth
    const from = s.frame ? s.target : this.zoom
    s.target = clamp(from * factor, this.minZoom, this.maxZoom)
    s.at = around ?? this.center()
    if (s.frame) return
    s.last = performance.now()
    const step = (now: number) => {
      // Frame-rate independent easing, done in log space so it feels the same at 6% and at 400%.
      const t = 1 - Math.exp(-(now - s.last) / WHEEL_ZOOM.easeMs)
      s.last = now
      const remaining = Math.log(s.target) - Math.log(this.zoom)
      const done = Math.abs(remaining) < 0.002
      this.zoomAround(done ? s.target : this.zoom * Math.exp(remaining * t), s.at)
      s.frame = done ? 0 : requestAnimationFrame(step)
    }
    s.frame = requestAnimationFrame(step)
  }

  private stopSmoothZoom() {
    cancelAnimationFrame(this.smooth.frame)
    this.smooth.frame = 0
  }

  private center(): Vec {
    return { x: this.size.w / 2, y: this.size.h / 2 }
  }

  /** Sets the zoom, keeping the world point under the screen point `at` fixed. */
  private zoomAround(next: number, at: Vec) {
    const world = this.toWorld(at)
    this.setView(next, { x: at.x - world.x * next, y: at.y - world.y * next })
  }

  /** Centers the content; animated unless the user prefers reduced motion. */
  zoomToFit(animate = true) {
    if (animate) this.userMoved = false
    this.stopSmoothZoom()
    const b = this.scene.contentBounds()
    if (!b || !this.size.w || !this.size.h) return
    const pad = this.fitPadding
    // Fit into the area above the bottom inset, and center there.
    const h = this.size.h - this.fitBottomInset
    const zoom = this.fitZoom ?? clamp(Math.min((this.size.w - pad * 2) / b.w, (h - pad * 2) / b.h), this.minZoom, 1.25)
    const offset = { x: this.size.w / 2 - (b.x + b.w / 2) * zoom, y: h / 2 - (b.y + b.h / 2) * zoom }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!animate || reduce) return this.setView(zoom, offset)

    cancelAnimationFrame(this.tween)
    const from = { zoom: this.zoom, offset: { ...this.offset } }
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 350)
      const e = 1 - Math.pow(1 - t, 3)
      this.setView(from.zoom + (zoom - from.zoom) * e, {
        x: from.offset.x + (offset.x - from.offset.x) * e,
        y: from.offset.y + (offset.y - from.offset.y) * e,
      })
      if (t < 1) this.tween = requestAnimationFrame(step)
    }
    this.tween = requestAnimationFrame(step)
  }

  // --- internals ---

  private listen<K extends keyof HTMLElementEventMap>(
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ) {
    const handler = fn.bind(this) as EventListener
    this.canvas.addEventListener(type, handler, opts)
    this.cleanup.push(() => this.canvas.removeEventListener(type, handler, opts))
  }

  private setView(zoom: number, offset: Vec) {
    const changed = zoom !== this.zoom
    this.zoom = zoom
    this.offset = offset
    if (changed) this.onZoomChange?.(zoom)
    this.onViewChange?.()
    this.render()
  }

  private toWorld(p: Vec): Vec {
    return { x: (p.x - this.offset.x) / this.zoom, y: (p.y - this.offset.y) / this.zoom }
  }

  private local(e: { clientX: number; clientY: number }): Vec {
    // Undo any CSS scale on the way (e.g. a dialog animating in), so points land in layout pixels.
    const r = this.canvas.getBoundingClientRect()
    const sx = r.width ? this.size.w / r.width : 1
    const sy = r.height ? this.size.h / r.height : 1
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy }
  }

  private readPalette() {
    const css = getComputedStyle(document.documentElement)
    const v = (name: string) => css.getPropertyValue(name).trim()
    this.palette = {
      surface: v('--surface') || '#fff',
      // A touch stronger than the page's own dot pattern, like a canvas grid.
      dot: document.documentElement.classList.contains('dark') ? 'rgba(255, 255, 255, 0.16)' : 'rgba(17, 19, 24, 0.22)',
      fg: v('--fg') || '#111',
      muted: v('--muted') || '#666',
      line: v('--line-strong') || 'rgba(0,0,0,.14)',
      dark: document.documentElement.classList.contains('dark'),
    }
  }

  private resize() {
    // Layout size, not getBoundingClientRect: that one includes CSS transforms, so a canvas
    // measured mid-animation (e.g. a dialog scaling in) would end up blurry and misaligned.
    const r = { width: this.canvas.clientWidth, height: this.canvas.clientHeight }
    if (!r.width || !r.height) return
    const prev = this.size
    this.dpr = window.devicePixelRatio || 1
    this.size = { w: r.width, h: r.height }
    this.canvas.width = Math.round(r.width * this.dpr)
    this.canvas.height = Math.round(r.height * this.dpr)
    if (!this.fitted || !this.userMoved) {
      this.fitted = true
      this.zoomToFit(false)
    } else {
      // Keep what was centered still centered.
      this.offset = { x: this.offset.x + (r.width - prev.w) / 2, y: this.offset.y + (r.height - prev.h) / 2 }
    }
    this.draw()
  }

  private draw() {
    const { ctx, dpr, zoom, offset, size, palette } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = palette.surface
    ctx.fillRect(0, 0, size.w, size.h)

    if (zoom >= GRID.hiddenBelow) {
      const step = GRID.spacing * zoom
      const r = (GRID.dotSize * zoom) / 2
      ctx.globalAlpha = clamp((zoom - GRID.hiddenBelow) / (GRID.fullFrom - GRID.hiddenBelow), 0, 1)
      ctx.fillStyle = palette.dot
      // First dot on screen: world multiples of the spacing, shifted by the pan offset.
      const ox = ((offset.x % step) + step) % step
      const oy = ((offset.y % step) + step) % step
      ctx.beginPath()
      for (let x = ox - step; x < size.w + r; x += step)
        for (let y = oy - step; y < size.h + r; y += step) {
          ctx.moveTo(x + r, y)
          ctx.arc(x, y, r, 0, Math.PI * 2)
        }
      ctx.fill()
      ctx.globalAlpha = 1
    }

    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * offset.x, dpr * offset.y)
    this.scene.draw(ctx, { zoom, palette })
    this.frameListeners.forEach((f) => f())
  }

  private onPointerDown(e: PointerEvent) {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    this.canvas.focus({ preventScroll: true })
    this.canvas.setPointerCapture(e.pointerId)
    cancelAnimationFrame(this.tween)
    this.stopSmoothZoom()
    const p = this.local(e)
    this.pointers.set(e.pointerId, p)

    if (this.pointers.size === 2) {
      // Second finger: switch to pinch (ending any drag in progress).
      if (this.gesture?.kind === 'drag') this.scene.onDragEnd?.(this.gesture.hit)
      const [a, b] = [...this.pointers.values()]
      this.gesture = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
      return
    }
    if (this.pointers.size > 2) return

    const world = this.toWorld(p)
    const hit = this.scene.hitTest(world, this.zoom)
    if (hit !== null) {
      this.gesture = { kind: 'drag', hit, last: world, moved: 0 }
      this.scene.onDragStart?.(hit, world)
      this.canvas.style.cursor = 'grabbing'
    } else {
      this.gesture = { kind: 'pan', last: p, moved: 0 }
      this.canvas.style.cursor = 'grabbing'
    }
    this.render()
  }

  private onPointerMove(e: PointerEvent) {
    const p = this.local(e)
    if (!this.pointers.has(e.pointerId)) {
      this.hover(p)
      return
    }
    this.pointers.set(e.pointerId, p)
    const g = this.gesture
    if (!g) return

    if (g.kind === 'pinch') {
      const [a, b] = [...this.pointers.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      this.offset = { x: this.offset.x + mid.x - g.mid.x, y: this.offset.y + mid.y - g.mid.y }
      if (g.dist > 0) this.zoomBy(dist / g.dist, mid)
      else this.render()
      g.dist = dist
      g.mid = mid
    } else if (g.kind === 'pan') {
      if (g.moved > 3) this.userMoved = true
      g.moved += Math.abs(p.x - g.last.x) + Math.abs(p.y - g.last.y)
      this.setView(this.zoom, { x: this.offset.x + p.x - g.last.x, y: this.offset.y + p.y - g.last.y })
      g.last = p
    } else {
      const world = this.toWorld(p)
      g.moved += (Math.abs(world.x - g.last.x) + Math.abs(world.y - g.last.y)) * this.zoom
      this.scene.onDragMove?.(g.hit, world, { x: world.x - g.last.x, y: world.y - g.last.y })
      g.last = world
      this.render()
    }
  }

  private onPointerUp(e: PointerEvent) {
    if (!this.pointers.delete(e.pointerId)) return
    const g = this.gesture
    const tap = (g?.kind === 'drag' || g?.kind === 'pan') && g.moved < 4 && e.type === 'pointerup'
    if (tap && this.onTap) {
      if (g.kind === 'drag') (this.scene.onDragCancel ?? this.scene.onDragEnd)?.call(this.scene, g.hit)
      this.onTap()
    } else {
      if (g?.kind === 'drag') this.scene.onDragEnd?.(g.hit)
      if (g?.kind === 'pan' && g.moved < 4) this.scene.onBackgroundClick?.()
    }
    // Lifting one finger of a pinch ends the gesture; the other finger doesn't start a pan.
    this.gesture = null
    if (!this.pointers.size && e.type === 'pointerup') this.hover(this.local(e))
    this.render()
  }

  /** Hover: tell the scene what's under the pointer, and show what a press would do. */
  private hover(p: Vec) {
    const hit = this.scene.hitTest(this.toWorld(p), this.zoom)
    this.canvas.style.cursor = this.scene.cursor?.(hit) ?? (hit !== null ? 'move' : 'grab')
    this.scene.onHover?.(hit)
    this.render()
  }

  private onPointerLeave(e: PointerEvent) {
    if (e.pointerType === 'mouse' && !this.pointers.size) {
      this.scene.onHover?.(null)
      this.render()
    }
  }

  /** Scrolling zooms around the cursor; panning is done by dragging the background. */
  private onWheel(e: WheelEvent) {
    const modified = e.ctrlKey || e.metaKey
    if (this.wheelZoom === 'modifier' && !modified) {
      this.onScrollPassThrough?.()
      return // let the page scroll
    }
    e.preventDefault()
    cancelAnimationFrame(this.tween)
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.size.h : 1
    // A trackpad pinch arrives as ctrl+wheel with small pixel deltas, so it gets a higher sensitivity;
    // ⌘/Ctrl + a mouse wheel sends big notches and keeps the mouse sensitivity.
    const pinch = e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 50
    const sensitivity = pinch ? WHEEL_ZOOM.pinchSensitivity : WHEEL_ZOOM.mouseSensitivity
    const step = -e.deltaY * scale * sensitivity // zoom change in log space, before acceleration
    if (!step) return

    // A pause or a change of direction starts a new gesture, back at the base speed.
    const now = performance.now()
    const direction = Math.sign(step)
    const w = this.wheel
    if (now - w.last > WHEEL_ZOOM.gestureGapMs || direction !== w.direction) w.travelled = 0
    w.last = now
    w.direction = direction

    // The speed grows exponentially with how far this gesture has already zoomed, up to a cap.
    const boost = Math.min(WHEEL_ZOOM.maxBoost, Math.exp(w.travelled / WHEEL_ZOOM.ramp))
    w.travelled += Math.abs(step)
    this.zoomSmoothly(Math.exp(step * boost), this.local(e))
  }

  private onDoubleClick(e: MouseEvent) {
    const world = this.toWorld(this.local(e))
    const hit = this.scene.hitTest(world, this.zoom)
    if (hit !== null) {
      this.scene.onDoubleClick?.(hit, world)
      this.render()
    }
  }

  private onKeyDown(e: KeyboardEvent) {
    if (this.scene.onKeyDown?.(e)) {
      e.preventDefault()
      this.render()
      return
    }
    const pan = (dx: number, dy: number) => {
      this.userMoved = true
      this.setView(this.zoom, { x: this.offset.x + dx, y: this.offset.y + dy })
    }
    const keys: Record<string, () => void> = {
      ArrowLeft: () => pan(60, 0),
      ArrowRight: () => pan(-60, 0),
      ArrowUp: () => pan(0, 60),
      ArrowDown: () => pan(0, -60),
      '+': () => this.zoomSmoothly(1.2),
      '=': () => this.zoomSmoothly(1.2),
      '-': () => this.zoomSmoothly(1 / 1.2),
      '0': () => this.zoomToFit(),
    }
    const run = keys[e.key]
    if (run && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      run()
    }
  }
}
