import { useEffect, useRef, useState } from 'react'
import { ConnectorsScene, sampleBoard } from '../../canvas/connectorsScene'
import { CanvasEngine } from '../../canvas/engine'

/** Interactive demo: drag stickies, pan, zoom, and watch smart connectors re-route around content. */
export function CanvasDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<CanvasEngine<string> | null>(null)
  const sceneRef = useRef<ConnectorsScene | null>(null)
  const [zoom, setZoom] = useState(1)
  const [showRouting, setShowRouting] = useState(false)

  useEffect(() => {
    const el = canvasRef.current!
    const { stickies, connectors } = sampleBoard({ portrait: el.clientHeight > el.clientWidth })
    const scene = new ConnectorsScene(stickies, connectors)
    const engine = new CanvasEngine(el, scene, { onZoomChange: setZoom })
    scene.onChange = engine.render
    sceneRef.current = scene
    engineRef.current = engine
    setZoom(engine.getZoom())
    // Re-measure text once the web font is in.
    document.fonts?.ready.then(engine.render)
    return () => engine.destroy()
  }, [])

  useEffect(() => {
    if (!sceneRef.current) return
    sceneRef.current.showRouting = showRouting
    engineRef.current?.render()
  }, [showRouting])

  const btn =
    'grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-fg-2 transition hover:bg-fg/10 focus-visible:outline-2 focus-visible:outline-sky-400'

  return (
    <div className="relative h-full overflow-hidden rounded-xl border border-line">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-roledescription="canvas"
        aria-label="Interactive canvas with six stickies joined by connectors. Drag stickies with a mouse or touch; arrow keys pan, plus and minus zoom, 0 fits everything in view."
        className="absolute inset-0 h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-inset"
      />

      <label className="absolute top-3 left-3 flex cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface/90 px-2.5 py-1.5 text-xs text-fg-2 backdrop-blur select-none">
        <input
          type="checkbox"
          checked={showRouting}
          onChange={(e) => setShowRouting(e.target.checked)}
          className="accent-sky-500"
        />
        Show how lines are routed
      </label>

      <div className="absolute right-3 bottom-3 flex items-center gap-0.5 rounded-lg border border-line-strong bg-surface/90 p-0.5 font-mono text-xs backdrop-blur">
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomBy(1 / 1.2)} aria-label="Zoom out">
          −
        </button>
        <span className="w-11 text-center text-muted tabular-nums" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomBy(1.2)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={btn} onClick={() => engineRef.current?.zoomToFit()} aria-label="Fit everything in view">
          Fit
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[55%] text-[11px] leading-snug text-subtle sm:block">
        Drag stickies · drag the background to pan · pinch or ⌘/Ctrl + scroll to zoom
      </p>
    </div>
  )
}
