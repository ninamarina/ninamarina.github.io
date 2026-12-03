import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CanvasEngine } from '../../canvas/engine'
import { MindMapScene, sampleMindMap } from '../../canvas/mindMapScene'
import type { Orientation } from '../../canvas/mindMapLayout'
import { DemoShell } from './DemoShell'

/** Interactive mind map: add, edit, collapse, delete and move branches, and watch it re-layout. */
export function MindMapDemo({ variant = 'dialog', onActivate }: { variant?: 'dialog' | 'card'; onActivate?: () => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  const setEditingRef = useRef(setEditing)

  return (
    <DemoShell
      variant={variant}
      onActivate={onActivate}
      cardZoom={0.41}
      label="Interactive mind map. Select a node, then press Tab to add a child, Enter to add a sibling, F2 to rename, Delete to remove it, and Escape to deselect. Drag a node onto another to move its branch, or a first-level branch across the root to move it to the other side. Arrow keys pan, plus and minus zoom."
      hint={
        variant === 'card'
          ? undefined // the card is too narrow to fit it beside the zoom controls
          : 'Select a node · Tab adds a child · Enter a sibling · double-click to rename · drag a branch onto a node, or across the root'
      }
      createScene={() => {
        const scene = new MindMapScene(sampleMindMap)
        scene.onEditRequest = (id) => setEditingRef.current(id)
        return scene
      }}
    >
      {({ scene, engine }) => (
        <>
          <LayoutToggle value={scene.orientation} onChange={(o) => scene.setOrientation(o)} />
          {editing && scene.nodes.has(editing) && (
            <NodeEditor
              key={editing}
              scene={scene}
              engine={engine}
              id={editing}
              onDone={() => {
                setEditing(null)
                engine.render()
              }}
            />
          )}
        </>
      )}
    </DemoShell>
  )
}

function LayoutToggle({ value, onChange }: { value: Orientation; onChange: (o: Orientation) => void }) {
  const option = (o: Orientation, label: string, icon: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={value === o}
      aria-label={label}
      title={label}
      onClick={() => onChange(o)}
      className={`grid h-7 w-8 place-items-center rounded-md transition focus-visible:outline-2 focus-visible:outline-sky-400 ${
        value === o ? 'bg-fg/10 text-fg' : 'text-muted hover:text-fg'
      }`}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d={icon} />
      </svg>
    </button>
  )
  return (
    <div
      role="radiogroup"
      aria-label="Mind map layout"
      className="absolute top-3 left-3 flex gap-0.5 rounded-lg border border-line-strong bg-surface/90 p-0.5 backdrop-blur"
    >
      {option('horizontal', 'Horizontal layout', 'M2 8h4M6 8c3 0 3-4 6-4M6 8c3 0 3 4 6 4')}
      {option('vertical', 'Vertical layout', 'M8 2v4M8 6c0 3-4 3-4 6M8 6c0 3 4 3 4 6')}
    </div>
  )
}

/** An input laid exactly over the node; the node grows as you type and the map re-lays out. */
function NodeEditor({
  scene,
  engine,
  id,
  onDone,
}: {
  scene: MindMapScene
  engine: CanvasEngine<unknown>
  id: string
  onDone: () => void
}) {
  const node = scene.nodes.get(id)!
  const original = useRef(node.text)
  const input = useRef<HTMLInputElement>(null)
  const done = useRef(false)

  useEffect(() => {
    input.current?.focus()
    input.current?.select()
  }, [])

  const finish = (keep: boolean) => {
    if (done.current) return
    done.current = true
    if (!keep || !input.current!.value.trim()) scene.setText(id, original.current)
    onDone()
    // Back to the canvas, so Tab / Enter keep building the map from the keyboard.
    engine.focus()
  }

  // Follow the node as drawn, every frame: it may still be easing into place, and the map
  // re-lays out (and the view pans or zooms) while you type.
  useLayoutEffect(() => {
    const place = () => {
      const el = input.current
      if (!el || !scene.nodes.has(id)) return
      const zoom = engine.getZoom()
      // Cover the node's outline too, which is stroked centered on its edge.
      const grow = ((node.parent ? 2 : 3) / 2) * zoom
      const r = scene.rect(id)
      const tl = engine.worldToScreen({ x: r.x, y: r.y })
      const w = r.w * zoom + grow * 2
      const h = r.h * zoom + grow * 2
      Object.assign(el.style, {
        left: `${tl.x - grow}px`,
        top: `${tl.y - grow}px`,
        width: `${w}px`,
        height: `${h}px`,
        fontSize: `${(node.parent ? 16 : 20) * zoom}px`,
        borderRadius: `${h / 2}px`,
      })
    }
    place()
    return engine.onFrame(place)
  }, [scene, engine, id, node])

  return (
    <input
      ref={input}
      defaultValue={node.text}
      aria-label="Node text"
      onChange={(e) => scene.setText(id, e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault()
          finish(true)
        } else if (e.key === 'Escape') finish(false)
      }}
      className="absolute border-2 border-sky-500 bg-white text-center font-medium text-neutral-900 outline-none dark:bg-[#1b1e2b] dark:text-white"
    />
  )
}
