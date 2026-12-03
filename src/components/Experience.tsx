import { motion } from 'motion/react'
import { accents, experience } from '../data/content'
import { SectionHeading } from './Projects'

export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="Experience" title="From infinite canvases to AI agents" />
      <ol className="relative mt-12 ml-3 border-l border-white/10">
        {experience.map((e, i) => {
          const a = accents[e.accent]
          return (
            <motion.li
              key={e.company}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="relative pb-12 pl-8 last:pb-0"
            >
              <span className={`absolute -left-[7px] top-1.5 size-3.5 rounded-full ring-4 ring-ink-950 ${a.dot}`} />
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="text-xl font-bold text-white">{e.company}</h3>
                <span className={`text-sm ${a.text}`}>{e.role}</span>
                <span className="font-mono text-xs text-zinc-500 md:ml-auto">{e.period}</span>
              </div>
              <p className="mt-2 max-w-3xl leading-relaxed text-zinc-400">{e.description}</p>
              {e.teams && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {e.teams.map((t) => (
                    <li key={t.name} className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-sm">
                      <span className="text-zinc-200">{t.name}</span>
                      <span className="ml-2 font-mono text-xs text-zinc-500">{t.period}</span>
                    </li>
                  ))}
                </ul>
              )}
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
