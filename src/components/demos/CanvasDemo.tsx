import { useEffect, useRef, useState } from 'react'
import { ConnectorsScene, sampleBoard } from '../../canvas/connectorsScene'
import { CanvasEngine } from '../../canvas/engine'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/**
 * Interactive demo: drag stickies, pan and zoom, and watch each connector pick the shape that fits.
 *
 * - `dialog`: the full demo; any scroll zooms.
 * - `card`: embedded in the page. A plain scroll keeps scrolling the page (with a hint), and zoom
 *   needs ⌘/Ctrl or a trackpad pinch. On touch screens it's view-only, so swiping scrolls the page
 *   and a tap opens the case study instead.
 */
export function CanvasDemo({ variant = 'dialog' }: { variant?: 'dialog' | 'card' }) {
  const card = variant === 'card'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<CanvasEngine<string> | null>(null)
  const [zoom, setZoom] = useState(1)
  const [hint, setHint] = useState(false)
  const hintTimer = useRef(0)

  useEffect(() => {
    const el = canvasRef.current!
    const { stickies, connectors } = sampleBoard({ portrait: el.clientHeight > el.clientWidth })
    const scene = new ConnectorsScene(stickies, connectors)
    const engine = new CanvasEngine(el, scene, {
      onZoomChange: setZoom,
      fitPadding: card ? 24 : 40,
      wheelZoom: card ? 'modifier' : 'scroll',
      onScrollPassThrough: () => {
        setHint(true)
        clearTimeout(hintTimer.current)
        hintTimer.current = window.setTimeout(() => setHint(false), 1400)
      },
    })
    scene.onChange = engine.render
    engineRef.current = engine
    setZoom(engine.getZoom())
    // Re-measure text once the web font is in.
    document.fonts?.ready.then(engine.render)
    return () => {
      clearTimeout(hintTimer.current)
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
        aria-label={`Interactive canvas with eight stickies joined by connectors. Drag stickies with a mouse or touch; arrow keys pan, plus and minus zoom, 0 fits everything in view.${
          card ? ` Hold ${isMac ? 'Command' : 'Control'} and scroll to zoom.` : ''
        }`}
        className="absolute inset-0 h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-inset"
      />

      {card && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 grid place-items-center bg-fg/25 transition-opacity duration-200 ${
            hint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-fg shadow-lg">
            Hold {isMac ? '⌘' : 'Ctrl'} and scroll to zoom
          </span>
        </div>
      )}

      <div className="absolute right-3 bottom-3 flex items-center gap-0.5 rounded-lg border border-line-strong bg-surface/90 p-0.5 font-mono text-xs backdrop-blur">
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomSmoothly(1 / 1.2)} aria-label="Zoom out">
          −
        </button>
        <span className="w-11 text-center text-muted tabular-nums" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomSmoothly(1.2)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomToFit()} aria-label="Fit everything in view">
          Fit
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[55%] text-[11px] leading-snug text-subtle sm:block">
        {card
          ? `Drag stickies · drag to pan · ${isMac ? '⌘' : 'Ctrl'} + scroll or pinch to zoom`
          : 'Drag stickies · drag the background to pan · scroll or pinch to zoom'}
      </p>
    </div>
  )
}
