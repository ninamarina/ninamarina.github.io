import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { CanvasEngine, type Scene } from '../../canvas/engine'
import { isMac } from '../../lib/platform'

/* eslint-disable @typescript-eslint/no-explicit-any */
export type DemoScene = Scene<any> & { onChange?: () => void }

export interface DemoApi<S extends DemoScene> {
  scene: S
  engine: CanvasEngine<any>
}

/**
 * Everything the canvas demos share: the canvas and its engine, zoom controls, and the two modes.
 *
 * - `dialog`: the full demo; any scroll zooms.
 * - `card`: embedded in the page. A plain scroll keeps scrolling the page (with a hint), and zoom
 *   needs ⌘/Ctrl or a trackpad pinch. A plain click opens the case study. On touch screens it's
 *   view-only, so swiping scrolls the page and a tap opens the case study instead.
 *
 * `children` renders extra overlays (toolbars, editors); it re-renders when the view or scene changes.
 */
export function DemoShell<S extends DemoScene>({
  variant = 'dialog',
  label,
  hint,
  createScene,
  cardZoom,
  onActivate,
  children,
}: {
  variant?: 'dialog' | 'card'
  /** Accessible description of the canvas and how to use it. */
  label: string
  /** Short usage line shown in the corner, if any. */
  hint?: string
  createScene: (portrait: boolean) => S
  /** Card only: the zoom the preview starts at (and Fit returns to), instead of fitting everything. */
  cardZoom?: number
  /**
   * Card only: a plain click or tap on the canvas calls this (to open the case study). Drags still
   * move things, and a double click still edits, so a click waits a moment to tell the two apart.
   */
  onActivate?: () => void
  children?: (api: DemoApi<S>) => ReactNode
}) {
  const card = variant === 'card'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [api, setApi] = useState<DemoApi<S> | null>(null)
  const [zoom, setZoom] = useState(1)
  const [scrollHint, setScrollHint] = useState(false)
  const hintTimer = useRef(0)
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const createRef = useRef(createScene)
  const cardZoomRef = useRef(cardZoom)
  const activateRef = useRef(onActivate)
  useEffect(() => {
    activateRef.current = onActivate
  })

  useEffect(() => {
    const el = canvasRef.current!
    const scene = createRef.current(el.clientHeight > el.clientWidth)
    // Long enough for the second click of a double click (most systems use ~500 ms at most, but
    // a double click is usually far quicker than that).
    const DOUBLE_CLICK_MS = 300
    let tapTimer = 0
    const cancelTap = () => clearTimeout(tapTimer)
    el.addEventListener('dblclick', cancelTap)
    const engine = new CanvasEngine(el, scene, {
      onTap:
        card && activateRef.current
          ? () => {
              const activate = () => activateRef.current?.()
              clearTimeout(tapTimer)
              // Scenes without double click actions open right away.
              if (scene.onDoubleClick) tapTimer = window.setTimeout(activate, DOUBLE_CLICK_MS)
              else activate()
            }
          : undefined,
      onZoomChange: setZoom,
      onViewChange: refresh,
      fitPadding: card ? 24 : 40,
      // Keep the diagram clear of the footer (usage hint and zoom controls).
      fitBottomInset: 28,
      fitZoom: card ? cardZoomRef.current : undefined,
      wheelZoom: card ? 'modifier' : 'scroll',
      onScrollPassThrough: () => {
        setScrollHint(true)
        clearTimeout(hintTimer.current)
        hintTimer.current = window.setTimeout(() => setScrollHint(false), 1400)
      },
    })
    scene.onChange = () => {
      engine.render()
      refresh()
    }
    setApi({ scene, engine })
    setZoom(engine.getZoom())
    // Re-measure text once the web font is in.
    document.fonts?.ready.then(() => {
      ;(scene as { remeasure?: () => void }).remeasure?.()
      engine.render()
    })
    return () => {
      cancelTap()
      clearTimeout(hintTimer.current)
      el.removeEventListener('dblclick', cancelTap)
      engine.destroy()
    }
  }, [card])

  const btn =
    'grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-fg-2 transition hover:bg-fg/10 focus-visible:outline-2 focus-visible:outline-sky-400'

  return (
    <div
      className={`relative h-full overflow-hidden rounded-xl border border-line ${
        card ? 'pointer-events-none pointer-fine:pointer-events-auto' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-roledescription="canvas"
        aria-label={`${label}${card ? ` Hold ${isMac ? 'Command' : 'Control'} and scroll to zoom.` : ''}`}
        className="absolute inset-0 h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-inset"
      />

      {api && children?.(api)}

      {card && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 grid place-items-center bg-fg/25 transition-opacity duration-200 ${
            scrollHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-fg shadow-lg">
            Hold {isMac ? '⌘' : 'Ctrl'} and scroll to zoom
          </span>
        </div>
      )}

      <div className="absolute right-3 bottom-3 flex items-center gap-0.5 rounded-lg border border-line-strong bg-surface/90 p-0.5 font-mono text-xs backdrop-blur">
        <button type="button" className={btn} onClick={() => api?.engine.zoomSmoothly(1 / 1.2)} aria-label="Zoom out">
          −
        </button>
        <span className="w-11 text-center text-muted tabular-nums" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" className={btn} onClick={() => api?.engine.zoomSmoothly(1.2)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={btn} onClick={() => api?.engine.zoomToFit()} aria-label="Fit everything in view">
          Fit
        </button>
      </div>

      {hint && (
        <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[55%] text-[11px] leading-snug text-subtle sm:block">
          {hint}
        </p>
      )}
    </div>
  )
}
