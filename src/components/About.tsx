import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { languages, profile, skills } from '../data/content'
import { SectionHeading } from './Projects'
import { asset } from '../lib/asset'

export function About() {
  const [miliPeeking, setMiliPeeking] = useState(false)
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
            {/* Easter egg: clicking the cat makes Mili peek over the top edge of this card. */}
            <div aria-hidden={!miliPeeking} className="pointer-events-none absolute right-5 bottom-full h-40 w-36 overflow-hidden">
              <AnimatePresence>
                {miliPeeking && (
                  <motion.img
                    src={asset('/images/mili-4.webp')}
                    alt="Mili peeking over the card"
                    width={640}
                    height={621}
                    initial={{ y: '100%' }}
                    animate={{ y: '42%' }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 14, stiffness: 160 }}
                    className="absolute bottom-0 w-full"
                  />
                )}
              </AnimatePresence>
            </div>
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
            {miliPeeking && <p className="font-hand mt-2 text-xl text-amber-700 dark:text-amber-200">that's Mili! 🐾</p>}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
