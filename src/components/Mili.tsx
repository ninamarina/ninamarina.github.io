import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { asset } from '../lib/asset'

// Everything about Mili, the cat. Easter eggs only — nothing here is linked from the main navigation.

const miliPhotos = [
  { src: asset('/images/mili-1.webp'), w: 640, h: 448, caption: 'sunbathing ☀️', alt: 'Mili stretched out on warm stone tiles' },
  { src: asset('/images/mili-2.webp'), w: 304, h: 640, caption: 'window supervisor', alt: 'Mili sitting on a sunny windowsill' },
  { src: asset('/images/mili-3.webp'), w: 622, h: 640, caption: 'do not disturb', alt: 'Mili lying down, looking over her shoulder' },
  { src: asset('/images/mili-4.webp'), w: 640, h: 621, caption: 'loaf mode 🍞', alt: 'Mili sitting like a loaf on a grey armchair' },
  { src: asset('/images/mili-5.webp'), w: 640, h: 536, caption: 'balcony patrol', alt: 'Mili walking along the balcony, tail up' },
]

/** Opened from the ⌘K menu by searching "cat" or "Mili". */
export function MiliGallery({ open, onClose }: { open: boolean; onClose: () => void }) {
  const areaRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  useFocusTrap(dialogRef, open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 overflow-y-auto bg-bg/90 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mili-title"
        >
          <div ref={areaRef} className="mx-auto flex min-h-full max-w-5xl flex-col items-center px-6 py-16">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              autoFocus
              className="fixed top-5 right-5 grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-fg-2 isolate overflow-hidden transition-[color,border-color] duration-300 ease-out hover:border-fg hover:text-bg before:absolute before:inset-0 before:-z-10 before:translate-y-full before:bg-fg before:transition-transform before:duration-300 before:ease-out hover:before:translate-y-0 motion-reduce:before:transition-none"
            >
              ✕
            </button>
            <motion.h2
              id="mili-title"
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="font-hand text-6xl text-amber-700 dark:text-amber-200"
            >
              Meet Mili 🐾
            </motion.h2>
            <p className="mt-3 text-center text-muted">
              Chief Napping Officer. Has reviewed every line of code I wrote from home. You found her!
            </p>
            <p className="mt-1 font-mono text-xs text-faint">(drag her around — she doesn't mind)</p>
            <div className="mt-10 flex flex-wrap items-end justify-center gap-x-6 gap-y-10" onClick={(e) => e.stopPropagation()}>
              {miliPhotos.map((p, i) => (
                <motion.figure
                  key={p.src}
                  drag
                  dragConstraints={areaRef}
                  dragElastic={0.2}
                  whileDrag={{ scale: 1.08, zIndex: 10 }}
                  whileHover={{ y: -6, rotate: i % 2 ? 2 : -2 }}
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.1 + i * 0.08, type: 'spring', damping: 18 }}
                  className="flex w-36 cursor-grab touch-none flex-col items-center select-none active:cursor-grabbing sm:w-40"
                >
                  <img
                    src={p.src}
                    alt={p.alt}
                    width={p.w}
                    height={p.h}
                    draggable={false}
                    className="pointer-events-none h-44 w-full object-contain object-bottom drop-shadow-[0_12px_20px_rgba(0,0,0,0.6)] sm:h-52"
                  />
                  <figcaption className="font-hand mt-2 text-2xl text-fg-2">{p.caption}</figcaption>
                </motion.figure>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Mili strolls across the bottom of the screen. Triggered by the Konami code. */
export function MiliWalk({ active, onDone }: { active: boolean; onDone: () => void }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          aria-live="polite"
          className="pointer-events-none fixed bottom-0 left-0 z-50"
          initial={reduce ? { opacity: 0, x: '40vw' } : { x: '100vw' }}
          animate={reduce ? { opacity: [0, 1, 1, 0], x: '40vw' } : { x: '-260px' }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 3 : 8, ease: 'linear' }}
          onAnimationComplete={onDone}
        >
          <motion.div
            className="relative"
            animate={reduce ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 0.45, repeat: Infinity }}
          >
            <span className="font-hand absolute -top-8 left-2 rounded-full bg-white px-3 py-0.5 text-xl whitespace-nowrap text-stone-800 shadow-lg">
              mrrp? 🐾
            </span>
            <img src={asset('/images/mili-5.webp')} alt="Mili walking across the page" width={640} height={536} className="h-40 w-auto drop-shadow-[0_8px_12px_rgba(0,0,0,0.6)]" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Peek geometry, in px, for a 144px-wide image (≈140px tall) inside a 160px-tall clipping box
// whose bottom edge sits on the top edge of the card. The image rests low enough that only the
// ear tips show; pulling it up (negative offset) reveals her.
const PEEK_REST_TOP = 132 // 160 - 132 = 28px of ears visible
const PEEK_EARS = 0
const PEEK_REVEALED = -72 // head and shoulders show
const PEEK_MAX = PEEK_REVEALED - 10
const PEEK_THRESHOLD = 24

/**
 * Mili's ears poke out above a card. Drag them up (or use the 🐈 button) to reveal her;
 * drag her back down to hide. Renders inside a `relative` card.
 * Uses plain pointer events and a CSS transition rather than Motion's drag, which kept the
 * resting offset out of sync with what was painted.
 */
export function MiliPeek({
  revealed,
  onRevealedChange,
  onUpChange,
}: {
  revealed: boolean
  onRevealedChange: (r: boolean) => void
  /** Live: whether she is currently above the halfway point (true while shown, false as soon as she's pulled down). */
  onUpChange: (up: boolean) => void
}) {
  const reduce = useReducedMotion()
  const [dragOffset, setDragOffset] = useState<number | null>(null)
  const start = useRef({ pointerY: 0, offset: 0 })
  const lastY = useRef(0)
  const draggingRef = useRef(false)

  const resting = revealed ? PEEK_REVEALED : PEEK_EARS
  const offset = dragOffset ?? resting
  const isUp = offset <= (PEEK_EARS + PEEK_REVEALED) / 2

  useEffect(() => onUpChange(isUp), [isUp, onUpChange])

  const onPointerDown = (e: ReactPointerEvent<HTMLImageElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { pointerY: e.clientY, offset: resting }
    lastY.current = e.clientY
    draggingRef.current = true
    setDragOffset(resting)
  }
  // Ends the drag wherever the pointer was released (on her or not), and settles her up or down.
  const finish = (clientY: number) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    const moved = clientY - start.current.pointerY
    setDragOffset(null)
    if (!revealed && moved < -PEEK_THRESHOLD) onRevealedChange(true)
    else if (revealed && moved > PEEK_THRESHOLD) onRevealedChange(false)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLImageElement>) => {
    if (dragOffset === null) return
    // The button was released somewhere we never heard about (e.g. outside the window).
    if (e.pointerType === 'mouse' && e.buttons === 0) return finish(lastY.current)
    lastY.current = e.clientY
    const next = start.current.offset + (e.clientY - start.current.pointerY)
    setDragOffset(Math.min(PEEK_EARS, Math.max(PEEK_MAX, next)))
  }

  // Safety net: if the browser drops the pointer capture, still end the drag on release anywhere.
  useEffect(() => {
    if (dragOffset === null) return
    const onUp = (e: PointerEvent) => finish(e.clientY)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onBlur)
    function onBlur() { finish(lastY.current) }
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onBlur)
    }
  })

  const dragging = dragOffset !== null
  return (
    <div className="pointer-events-none absolute right-5 bottom-full h-40 w-36 overflow-hidden">
      <img
        src={asset('/images/mili-4.webp')}
        alt={revealed ? 'Mili the cat, peeking over the card' : 'Two cat ears poking out over the card'}
        title={revealed ? undefined : 'psst… pull me up'}
        width={640}
        height={621}
        draggable={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finish(e.clientY)}
        onPointerCancel={() => finish(lastY.current)}
        onLostPointerCapture={() => finish(lastY.current)}
        style={{
          top: PEEK_REST_TOP,
          transform: `translateY(${offset}px)`,
          transition: dragging || reduce ? 'none' : 'transform 450ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        className={`pointer-events-auto absolute left-0 w-full touch-none select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${!revealed && !dragging && !reduce ? 'animate-ear-twitch' : ''}`}
      />
    </div>
  )
}
