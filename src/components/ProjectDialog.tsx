import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, type RefObject } from 'react'
import { accents, liveDemoKinds, type Project } from '../data/content'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { DemoPreview } from './DemoPreview'
import { LiveDemo } from './demos/LiveDemo'

export function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  useFocusTrap(dialogRef, !!project)

  useEffect(() => {
    if (!project) return
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [project, onClose])

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 dark:bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-title"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-line-strong bg-surface p-6 shadow-2xl sm:rounded-3xl sm:p-8"
          >
            <DialogBody project={project} closeRef={closeRef} onClose={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function DialogBody({
  project: p,
  closeRef,
  onClose,
}: {
  project: Project
  closeRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
}) {
  const a = accents[p.accent]
  return (
    <>
      <div className="flex items-start gap-4">
        <div>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className={`size-1.5 rounded-full ${a.dot}`} />
            <span className="font-medium text-fg-2">{p.company}</span>· {p.team} · {p.period}
          </p>
          <h2 id="project-title" className="mt-2 text-2xl font-bold text-fg sm:text-3xl">
            {p.title}
          </h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="relative ml-auto grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-surface text-muted isolate overflow-hidden transition-[color,border-color] duration-300 ease-out hover:border-fg hover:text-bg before:absolute before:inset-0 before:-z-10 before:translate-y-full before:bg-fg before:transition-transform before:duration-300 before:ease-out hover:before:translate-y-0 motion-reduce:before:transition-none"
        >
          ✕
        </button>
      </div>

      <p className="mt-4 leading-relaxed text-fg-2">{p.summary}</p>

      {p.demo && (
        <div className="mt-6">
          {p.demo.status === 'live' && liveDemoKinds.includes(p.demo.kind) ? (
            // The canvases fill a fixed frame; the dashboard is as tall as its content.
            <div className={p.demo.kind === 'kpi' ? '' : 'h-[28rem] sm:h-[30rem]'}>
              <LiveDemo kind={p.demo.kind} variant="dialog" />
            </div>
          ) : (
            <div className="h-60">
              <DemoPreview kind={p.demo.kind} />
            </div>
          )}
          <p className="mt-2 flex items-center gap-2 text-xs text-subtle">
            <span
              className={`rounded-full px-2 py-0.5 ${
                p.demo.status === 'live' ? 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300' : 'bg-fg/5 text-muted'
              }`}
            >
              {p.demo.status === 'live' ? 'Live demo' : 'Interactive demo coming soon'}
            </span>
            {p.demo.label}
          </p>
        </div>
      )}

      <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-subtle">What I did</h3>
      <ul className="mt-3 space-y-2.5">
        {p.highlights.map((h) => (
          <li key={h} className="flex gap-3 text-fg-2">
            <span className={`mt-2 size-1.5 shrink-0 rounded-full ${a.dot}`} />
            <span className="leading-relaxed">{h}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-subtle">Stack</h3>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.stack.map((s) => (
          <span key={s} className={`rounded-full px-2.5 py-0.5 text-xs ring-1 ${a.chip}`}>
            {s}
          </span>
        ))}
      </div>

      {p.links && (
        <div className="mt-8 flex flex-wrap gap-3">
          {p.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-line-strong px-4 py-2 text-sm text-fg transition hover:border-fg/30"
            >
              {l.label} ↗
            </a>
          ))}
        </div>
      )}
    </>
  )
}
