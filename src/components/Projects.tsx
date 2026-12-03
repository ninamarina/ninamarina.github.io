import { motion } from 'motion/react'
import { accents, projects, type Project } from '../data/content'
import { DemoPreview } from './DemoPreview'

const sizeClasses: Record<Project['size'], string> = {
  lg: 'md:col-span-4 md:row-span-2',
  md: 'md:col-span-2 md:row-span-2',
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
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(p.id)}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.06 }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-white/5 bg-ink-900/60 p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${a.border} ${sizeClasses[p.size]}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-gradient-to-br ${a.glow} to-transparent opacity-60 blur-2xl transition-opacity group-hover:opacity-100`}
      />
      <div className="relative flex items-center gap-2 text-xs text-zinc-400">
        <span className={`size-1.5 rounded-full ${a.dot}`} />
        <span className="font-medium text-zinc-300">{p.company}</span>
        <span>·</span>
        <span>{p.team}</span>
        {p.role && (
          <span className={`ml-1 rounded-full px-2 py-0.5 ring-1 ${a.chip}`}>{p.role}</span>
        )}
      </div>
      <h3 className="relative mt-3 text-lg font-bold leading-snug text-white sm:text-xl">{p.title}</h3>
      <p className={`relative mt-2 text-sm leading-relaxed text-zinc-400 ${p.size === 'sm' ? 'line-clamp-3' : ''}`}>
        {p.summary}
      </p>

      {showPreview && p.demo && (
        <div className="relative mt-5 flex-1">
          <DemoPreview kind={p.demo.kind} />
        </div>
      )}

      <div className="relative mt-5 flex flex-wrap items-center gap-1.5">
        {p.stack.slice(0, p.size === 'sm' ? 3 : 5).map((s) => (
          <span key={s} className={`rounded-full px-2.5 py-0.5 text-[11px] ring-1 ${a.chip}`}>
            {s}
          </span>
        ))}
        <span className={`ml-auto text-xs font-medium ${a.text} opacity-0 transition-opacity group-hover:opacity-100`}>
          Case study →
        </span>
      </div>
    </motion.button>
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
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-300">{eyebrow}</p>
      <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 max-w-2xl text-zinc-400">{subtitle}</p>}
    </motion.div>
  )
}
