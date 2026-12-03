import { motion } from 'motion/react'
import { profile } from '../data/content'

const YEAR = new Date().getFullYear()

export function Contact() {
  return (
    <section id="contact" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-ink-900 p-10 text-center sm:p-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-600/20 via-transparent to-sky-500/20"
        />
        <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Let’s build something <span className="text-gradient">that ships.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-lg text-zinc-400">
          I’m always happy to talk about frontend architecture, design systems, canvases or AI products.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={profile.links.linkedin}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-zinc-200"
          >
            Message me on LinkedIn ↗
          </a>
          <a
            href={profile.links.github}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/30"
          >
            GitHub ↗
          </a>
        </div>
      </motion.div>
      <footer className="mt-12 flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
        <span>© {YEAR} {profile.name}</span>
        <span>Built with React, TypeScript, Tailwind & Claude</span>
      </footer>
    </section>
  )
}
