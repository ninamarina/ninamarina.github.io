import { motion } from 'motion/react'
import { useRef } from 'react'
import { profile, stats } from '../data/content'
import { asset } from '../lib/asset'

// Placeholder hero canvas: DOM stickies draggable with Motion.
// Will be replaced by the Canvas 2D engine.
const stickies = [
  { text: "Hi! I'm Nina 👋", color: 'bg-amber-200', x: '5%', y: '8%', rotate: -4, size: 'w-[42%]' },
  { text: 'Frontend · Design systems · AI products', color: 'bg-cyan-200', x: '9%', y: '38%', rotate: 2, size: 'w-[42%]' },
  { text: 'Infinite canvas & connectors @ Mural', color: 'bg-pink-200', x: '4%', y: '68%', rotate: -2, size: 'w-[42%]' },
  // Easter egg: Mili is hiding under this one.
  { text: 'Board games & cats 🐈', color: 'bg-lime-200', x: '63%', y: '58%', rotate: 3, size: 'w-[27%] aspect-square' },
]

/**
 * Pressing a note, the photo or Mili hands it over to the drag: the wiggle (see index.css) stops
 * right there and eases back from wherever it was, instead of snapping, while Motion straightens
 * and lifts the item.
 */
function stopWiggle(item: HTMLElement) {
  const body = item.querySelector<HTMLElement>('[data-wiggle-body]')
  const angle = body ? getComputedStyle(body).rotate : 'none'
  item.setAttribute('data-pressed', '') // drops the animation until the pointer leaves
  if (!body || angle === 'none' || angle === '0deg') return
  body.style.rotate = angle
  body.getBoundingClientRect() // commit that angle before transitioning away from it
  body.style.transition = 'rotate 150ms ease-out'
  body.style.rotate = '0deg'
  body.addEventListener('transitionend', () => body.style.removeProperty('transition'), { once: true })
}

/** What every draggable item on the hero board shares. */
const item = 'absolute cursor-grab touch-none select-none active:cursor-grabbing'

export function Hero() {
  const boardRef = useRef<HTMLDivElement>(null)
  // Like a real desk: whatever you last picked up stays on top of the pile.
  const topZ = useRef(0)
  const press = (el: HTMLElement) => {
    el.style.zIndex = String(++topZ.current)
    stopWiggle(el)
  }

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-16 md:pt-36">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-400/25 via-sky-300/20 to-emerald-300/15 blur-3xl dark:from-violet-600/25 dark:via-sky-500/15 dark:to-emerald-500/10"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line-strong bg-fg/5 px-3 py-1 text-xs text-fg-2">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {profile.role} · {profile.location}
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight text-fg sm:text-6xl">
            {profile.name}
            <span className="text-gradient mt-3 block text-3xl sm:text-5xl">{profile.tagline}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{profile.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#work"
              className="rounded-xl bg-fg px-5 py-2.5 text-sm font-semibold text-bg transition hover:opacity-85"
            >
              See my work
            </a>
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-line-strong px-5 py-2.5 text-sm font-semibold text-fg transition hover:border-fg/30"
            >
              LinkedIn ↗
            </a>
            <a
              href={profile.links.github}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-line-strong px-5 py-2.5 text-sm font-semibold text-fg transition hover:border-fg/30"
            >
              GitHub ↗
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative"
        >
          <div
            ref={boardRef}
            className="bg-dots relative isolate aspect-[4/3] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl shadow-violet-900/10 dark:shadow-violet-900/20"
            aria-label="A small canvas with draggable sticky notes"
          >
            <motion.figure
              drag
              dragConstraints={boardRef}
              dragMomentum={false}
              whileDrag={{ scale: 1.06, rotate: 0 }}
              initial={{ rotate: -6 }}
              style={{ left: '64.5%', top: '66%' }}
              onPointerDown={(e) => press(e.currentTarget)}
              onPointerLeave={(e) => e.currentTarget.removeAttribute('data-pressed')}
              data-wiggle
              className={`${item} w-[24%]`}
            >
              <img
                data-wiggle-body
                src={asset('/images/mili-1.webp')}
                alt="Mili the cat, stretched out sunbathing"
                width={640}
                height={448}
                draggable={false}
                className="pointer-events-none w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
              />
            </motion.figure>
            <motion.div
              drag
              dragConstraints={boardRef}
              dragMomentum={false}
              whileDrag={{ scale: 1.05, rotate: 0 }}
              initial={{ rotate: 4 }}
              style={{ left: '58%', top: '5%' }}
              onPointerDown={(e) => press(e.currentTarget)}
              onPointerLeave={(e) => e.currentTarget.removeAttribute('data-pressed')}
              data-wiggle
              className={`${item} w-[32%]`}
            >
              <figure data-wiggle-body className="rounded-sm bg-white p-2 pb-1 shadow-xl shadow-black/50">
                <img
                  src={asset('/images/nina-400.webp')}
                  srcSet={`${asset('/images/nina-400.webp')} 400w, ${asset('/images/nina-800.webp')} 800w`}
                  sizes="(min-width: 768px) 170px, 30vw"
                  alt="Portrait of Nina Repetto, smiling, outdoors under green trees"
                  width={400}
                  height={400}
                  draggable={false}
                  className="pointer-events-none aspect-square w-full object-cover"
                />
                <figcaption className="font-hand py-1 text-center text-lg leading-none text-stone-700">
                  that's me! ✨
                </figcaption>
              </figure>
            </motion.div>
            {stickies.map((s) => (
              <motion.div
                key={s.text}
                drag
                dragConstraints={boardRef}
                dragMomentum={false}
                whileDrag={{ scale: 1.06, rotate: 0 }}
                initial={{ rotate: s.rotate }}
                style={{ left: s.x, top: s.y }}
                onPointerDown={(e) => press(e.currentTarget)}
                onPointerLeave={(e) => e.currentTarget.removeAttribute('data-pressed')}
                data-wiggle
                className={`${item} ${s.size}`}
              >
                <div
                  data-wiggle-body
                  className={`h-full rounded-md p-3 text-sm font-semibold leading-snug text-stone-900 shadow-lg shadow-black/40 ${s.color}`}
                >
                  {s.text}
                </div>
              </motion.div>
            ))}
            <span className="absolute bottom-3 left-3 font-mono text-[11px] text-subtle">drag the notes ✋</span>
          </div>
        </motion.div>
      </div>

      <dl className="relative mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-4 px-5 md:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.08 }}
            className="flex flex-col rounded-2xl border border-line bg-fg/[0.02] p-5"
          >
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="order-first text-3xl font-bold text-fg">{s.value}</dd>
          </motion.div>
        ))}
      </dl>
    </section>
  )
}
