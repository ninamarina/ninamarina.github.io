import { motion } from 'motion/react'
import { useState } from 'react'
import { languages, profile, skills } from '../data/content'
import { asset } from '../lib/asset'
import { MiliPeek } from './Mili'
import { SectionHeading } from './Projects'

export function About() {
  const [miliPeeking, setMiliPeeking] = useState(false)
  const [miliUp, setMiliUp] = useState(false)
  return (
    <section id="about" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="About" title="Design-minded engineer, systems thinker" />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-3xl border border-line bg-surface/70 p-6 md:col-span-2 md:self-start"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            {skills.map((g) => (
              <div key={g.group}>
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-subtle">{g.group}</h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {g.items.map((s) => (
                    <span key={s} className="rounded-full border border-line-strong bg-fg/[0.03] px-3 py-1 text-sm text-fg-2">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="flex flex-col gap-4"
        >
          <figure className="relative overflow-hidden rounded-3xl border border-line">
            <img
              src={asset('/images/nina-800.webp')}
              alt="Nina Repetto smiling outdoors"
              width={800}
              height={800}
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 to-transparent p-5 pt-12">
              <p className="font-semibold text-white">{profile.name}</p>
              <p className="text-sm text-zinc-300">{profile.role} · {profile.location.split(',')[0]}</p>
            </figcaption>
          </figure>
          <div className="rounded-3xl border border-line bg-surface/70 p-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-subtle">Education</h3>
            <p className="mt-3 font-semibold text-fg">Universidad de Buenos Aires</p>
            <p className="text-sm text-muted">Computer Science · 2008 – 2012</p>
          </div>
          <div className="rounded-3xl border border-line bg-surface/70 p-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-subtle">Languages</h3>
            <ul className="mt-3 space-y-1 text-sm text-fg-2">
              {languages.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <div className="relative rounded-3xl border border-amber-500/25 bg-surface bg-gradient-to-br from-amber-300/20 to-rose-300/10 dark:border-amber-400/20 dark:from-amber-400/10 dark:to-rose-400/5 p-6">
            {/* Easter egg: Mili's ears poke out above this card. Drag them up, or click the 🐈, to see her. */}
            <MiliPeek revealed={miliPeeking} onRevealedChange={setMiliPeeking} onUpChange={setMiliUp} />
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-amber-700/80 dark:text-amber-200/70">Off the clock</h3>
            <p className="mt-3 text-fg-2">
              🎲 Board game enthusiast ·{' '}
              <button
                type="button"
                onClick={() => setMiliPeeking((p) => !p)}
                aria-pressed={miliPeeking}
                aria-label="Cat person — say hi to Mili"
                className="inline-block cursor-pointer transition-transform hover:scale-125 hover:-rotate-12"
              >
                🐈
              </button>{' '}
              cat person · based in {profile.location.split(',')[0]}
            </p>
            {/* Overlaid (not in the flow), so it fades in without resizing the card or pushing anything down. */}
            <p
              aria-hidden={!miliUp}
              className={`font-hand pointer-events-none absolute top-4 right-6 -rotate-3 text-xl text-amber-700 transition-opacity duration-300 motion-reduce:transition-none dark:text-amber-200 ${
                miliUp ? 'opacity-100' : 'opacity-0'
              }`}
            >
              that's Mili! 🐾
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
