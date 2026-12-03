import { motion } from 'motion/react'
import { accents, experience } from '../data/content'
import { SectionHeading } from './Projects'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Sep 2023 – Oct 2026" → its length in months and "2023 – 2026". */
function span(period: string) {
  const [from, to] = period.split(' – ').map((d) => {
    const [month, year] = d.split(' ')
    return { year, months: Number(year) * 12 + MONTHS.indexOf(month) }
  })
  return { months: to.months - from.months, years: `${from.year} – ${to.year}` }
}

/**
 * The career at a glance, as one line: each job a stretch of it as long as the time spent there.
 * The details live in the CV and on LinkedIn. On narrow screens it's a plain list.
 */
export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="Experience" title="From infinite canvases to AI agents" />
      {/* Newest first in the list; oldest on the left in the line. */}
      <ol className="mt-12 grid gap-5 md:flex md:flex-row-reverse md:gap-1.5">
        {experience.map((e, i) => {
          const a = accents[e.accent]
          const { months, years } = span(e.period)
          return (
            <motion.li
              key={e.company}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: (experience.length - 1 - i) * 0.08 }}
              style={{ flex: `${months} 1 0` }}
              className="flex min-w-0 gap-3 md:block"
            >
              <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full md:mt-0 md:block md:h-2 md:w-full ${a.dot}`} />
              <div className="md:mt-3 md:pr-3">
                <p className="font-mono text-xs text-subtle">{years}</p>
                <h3 className="mt-1 font-semibold leading-snug text-fg">{e.company}</h3>
                <p className={`text-sm ${a.text}`}>{e.role}</p>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
