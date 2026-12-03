import { motion } from 'motion/react'
import { accents, liveDemoKinds, projects, type Project } from '../data/content'
import { DemoPreview } from './DemoPreview'
import { LiveDemo } from './demos/LiveDemo'

const sizeClasses: Record<Project['size'], string> = {
  lg: 'md:col-span-4 md:row-span-2',
  md: 'md:col-span-2 md:row-span-2',
  half: 'md:col-span-3',
  sm: 'md:col-span-2',
}

export function Projects({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <section id="work" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading
        eyebrow="Selected work"
        title="Things I built that made it to production"
        subtitle="Each project links to a short case study. Demos are original recreations with sample data — not production code."
      />
      <div className="mt-12 grid grid-flow-dense grid-cols-1 gap-4 md:auto-rows-[minmax(190px,auto)] md:grid-cols-6">
        {projects.map((p, i) => (
          <ProjectCard key={p.id} project={p} index={i} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}

function ProjectCard({ project: p, index, onOpen }: { project: Project; index: number; onOpen: (id: string) => void }) {
  const a = accents[p.accent]
  const showPreview = p.demo && p.size !== 'sm'
  // Live demos play right on the card; the others show a static preview.
  const live = !!p.demo && p.demo.status === 'live' && liveDemoKinds.includes(p.demo.kind)
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.06 }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface/70 p-5 text-left transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-2xl has-[>button:focus-visible]:-translate-y-1.5 has-[>button:focus-visible]:shadow-2xl motion-reduce:translate-y-0! has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-offset-2 has-[>button:focus-visible]:outline-sky-400 ${a.border} ${a.shadow} ${sizeClasses[p.size]}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-gradient-to-br ${a.glow} to-transparent opacity-60 blur-2xl transition-opacity group-hover:opacity-100`}
      />
      {/* The whole card opens the case study: this button sits underneath everything, and the content
          lets clicks through to it. A live demo keeps its drags (and double clicks) and hands plain
          clicks back via onActivate. */}
      <button
        type="button"
        onClick={() => onOpen(p.id)}
        aria-label={`${p.title}: open case study`}
        className="absolute inset-0 cursor-pointer rounded-3xl focus:outline-none"
      />
      <div className="pointer-events-none relative flex items-center gap-2 text-xs text-muted">
        <span className={`size-1.5 rounded-full ${a.dot}`} />
        <span className="font-medium text-fg-2">{p.company}</span>
        <span>·</span>
        <span>{p.team}</span>
        {p.role && (
          <span className={`ml-1 rounded-full px-2 py-0.5 ring-1 ${a.chip}`}>{p.role}</span>
        )}
      </div>
      <h3 className="pointer-events-none relative mt-3 text-lg font-bold leading-snug text-fg sm:text-xl">{p.title}</h3>
      <p className={`pointer-events-none relative mt-2 text-sm leading-relaxed text-muted ${p.size === 'sm' ? 'line-clamp-3' : ''}`}>
        {p.summary}
      </p>

      {showPreview && p.demo && (
        <div className={`pointer-events-none relative mt-5 flex-1 ${live ? 'min-h-80' : ''}`}>
          {live ? <LiveDemo kind={p.demo.kind} variant="card" onActivate={() => onOpen(p.id)} /> : <DemoPreview kind={p.demo.kind} />}
        </div>
      )}

      <div className="pointer-events-none relative mt-5 flex flex-wrap items-center gap-1.5">
        {p.stack.slice(0, p.size === 'sm' ? 3 : 5).map((s) => (
          <span key={s} className={`rounded-full px-2.5 py-0.5 text-[11px] ring-1 ${a.chip}`}>
            {s}
          </span>
        ))}
        <span className={`ml-auto text-xs font-medium ${a.text} opacity-0 transition-opacity group-hover:opacity-100 group-has-[>button:focus-visible]:opacity-100`}>
          Case study →
        </span>
      </div>
    </motion.div>
  )
}

export function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-700 dark:text-sky-300">{eyebrow}</p>
      <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 max-w-2xl text-muted">{subtitle}</p>}
    </motion.div>
  )
}
