import { useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  FIRST_WEEK,
  WEEKS,
  componentCoverage,
  dialtoneUsages,
  insightsFor,
  newComponents,
  newComponentsAt,
  nonDialtoneUsages,
  semanticColors,
  tokenAdoption,
  totalWarnings,
  weekLabel,
  type Insight,
  type MetricRef,
} from './kpi/data'

const LAST_WEEK = WEEKS - 1

/**
 * A design system adoption dashboard with sample data, led by its AI insights: pick a week and they
 * are written again from that week's numbers; point at one and the dashboard shows what it's about.
 */
export function KpiDemo({ variant = 'dialog' }: { variant?: 'dialog' | 'card' }) {
  const [week, setWeek] = useState(LAST_WEEK)
  const [focus, setFocus] = useState<MetricRef | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  // The card starts writing once it scrolls into view.
  const inView = useInView(rootRef, { once: true, margin: '-80px' })
  const typed = useTyping(week, variant === 'dialog' || inView)
  const insights = insightsFor(week)
  const card = variant === 'card'

  // What a tile or chart looks like while an insight is pointed at: the one it's about lights up.
  const spot = (...refs: MetricRef[]) =>
    !focus
      ? ''
      : refs.includes(focus)
        ? 'ring-2 ring-violet-400/70 ring-offset-2 ring-offset-surface'
        : 'opacity-40'

  return (
    <div ref={rootRef} className={`flex flex-col ${card ? 'h-full gap-3' : 'gap-5'}`}>
      {!card && <WeekPicker week={week} onChange={setWeek} />}

      <InsightsPanel
        week={week}
        insights={insights}
        typed={typed}
        compact={card}
        focus={focus}
        onFocus={card ? undefined : setFocus}
      />

      <div className={`grid gap-3 ${card ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 md:grid-cols-4'}`}>
        <KpiTile label="Component coverage" series={componentCoverage} week={week} unit="%" className={spot('components', 'nonDialtone')} />
        <KpiTile label="Token adoption" series={tokenAdoption} week={week} unit="%" className={spot('tokens')} />
        <KpiTile label="Semantic colors" series={semanticColors} week={week} unit="%" className={spot('colors')} />
        <KpiTile label="Lint warnings" series={totalWarnings} week={week} lowerIsBetter className={spot('lint')} />
      </div>

      {!card && (
        <div className="grid gap-3 md:grid-cols-3">
          <UsageChart week={week} onWeek={setWeek} focus={focus} className={`md:col-span-2 ${spot('components', 'nonDialtone')}`} />
          <NewComponents week={week} className={spot('new')} />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------------------------------ */

/**
 * How far the insights for `key` have been written, as milliseconds since it started (Infinity
 * once done, or right away with reduced motion). Starting over whenever the week changes.
 */
function useTyping(key: number, active: boolean) {
  const reduce = useReducedMotion()
  // Tagged with its key, so a new week reads as "not started" from its very first render.
  const [progress, setProgress] = useState({ key, elapsed: 0 })
  useEffect(() => {
    if (!active || reduce) return
    const start = performance.now()
    let raf = 0
    const tick = () => {
      const t = performance.now() - start
      setProgress({ key, elapsed: t > 4000 ? Infinity : t })
      if (t <= 4000) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key, active, reduce])
  if (reduce) return Infinity
  return active && progress.key === key ? progress.elapsed : 0
}

/** Before writing, a beat of "reading the metrics". Then each line types out, a little after the last. */
const THINK_MS = 450
const CHARS_PER_MS = 0.12
const STAGGER_MS = 90

const columns = [
  { key: 'highlights', title: 'Highlights', icon: '✓', tone: 'text-emerald-700 bg-emerald-500/12 dark:text-emerald-300 dark:bg-emerald-400/12' },
  { key: 'lowlights', title: 'Lowlights', icon: '!', tone: 'text-amber-700 bg-amber-500/12 dark:text-amber-300 dark:bg-amber-400/12' },
  { key: 'nextSteps', title: 'Next steps', icon: '→', tone: 'text-sky-700 bg-sky-500/12 dark:text-sky-300 dark:bg-sky-400/12' },
] as const

function InsightsPanel({
  week,
  insights,
  typed,
  compact,
  focus,
  onFocus,
}: {
  week: number
  insights: ReturnType<typeof insightsFor>
  typed: number
  compact: boolean
  focus: MetricRef | null
  onFocus?: (ref: MetricRef | null) => void
}) {
  const thinking = typed < THINK_MS
  const writing = typed !== Infinity
  // Lines start one after another across the columns, each a little after the one before.
  const visible = columns.map((col) => (compact ? insights[col.key].slice(0, 1) : insights[col.key]))
  const firstLine = visible.map((_, i) => visible.slice(0, i).reduce((n, items) => n + items.length, 0))

  return (
    // A gradient hairline around the panel, so it reads as the AI part of the page.
    <section
      aria-label="AI insights"
      className="rounded-2xl bg-gradient-to-r from-violet-500/70 via-sky-400/60 to-emerald-400/70 p-px shadow-lg shadow-violet-500/10"
    >
      <div className={`h-full rounded-[15px] bg-surface ${compact ? 'p-3.5' : 'p-5'}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold">
            <Sparkle className={`size-4 text-violet-500 ${writing ? 'animate-pulse' : ''}`} />
            <span className="bg-gradient-to-r from-violet-600 via-sky-600 to-emerald-600 bg-clip-text text-transparent dark:from-violet-300 dark:via-sky-300 dark:to-emerald-300">
              AI insights
            </span>
          </h3>
          <p className="text-xs text-subtle" aria-live="polite">
            {thinking ? `Reading the metrics for the week of ${weekLabel(week)}…` : `Generated from the week of ${weekLabel(week)}`}
          </p>
        </div>

        <div className={`mt-3 grid ${compact ? 'gap-1.5' : 'gap-5 sm:grid-cols-3'}`}>
          {columns.map((col, c) => {
            const items = visible[c]
            return (
              <div key={col.key} className={compact ? 'flex items-start gap-2' : ''}>
                {compact ? (
                  <Badge tone={col.tone} icon={col.icon} />
                ) : (
                  <h4 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted">
                    <Badge tone={col.tone} icon={col.icon} />
                    {col.title}
                  </h4>
                )}
                <ul className={compact ? 'min-w-0 flex-1' : 'mt-2.5 space-y-1'}>
                  {items.map((insight, i) => {
                    const start = THINK_MS + (firstLine[c] + i) * STAGGER_MS
                    const shown = thinking ? 0 : Math.max(0, (typed - start) * CHARS_PER_MS)
                    return (
                      <InsightLine
                        key={insight.text}
                        insight={insight}
                        shown={shown}
                        thinking={thinking}
                        compact={compact}
                        active={focus === insight.ref}
                        onFocus={onFocus}
                      />
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
        {!compact && (
          <p className="mt-4 border-t border-line pt-3 text-[11px] text-subtle">
            Sample data. In the real weekly reports, Claude wrote these insights from that week's metrics;
            here they're put together from the sample numbers, in the same style.
          </p>
        )}
      </div>
    </section>
  )
}

function InsightLine({
  insight,
  shown,
  thinking,
  compact,
  active,
  onFocus,
}: {
  insight: Insight
  shown: number
  thinking: boolean
  compact: boolean
  active: boolean
  onFocus?: (ref: MetricRef | null) => void
}) {
  const interactive = !!onFocus
  return (
    <li
      tabIndex={interactive ? 0 : undefined}
      onPointerEnter={() => onFocus?.(insight.ref)}
      onPointerLeave={() => onFocus?.(null)}
      onFocus={() => onFocus?.(insight.ref)}
      onBlur={() => onFocus?.(null)}
      className={`relative rounded-lg text-sm leading-snug text-fg-2 ${compact ? 'truncate py-0.5' : '-mx-2 px-2 py-1.5'} ${
        interactive ? 'cursor-default outline-none transition-colors hover:bg-fg/5 focus-visible:bg-fg/5 focus-visible:ring-2 focus-visible:ring-sky-400' : ''
      } ${active ? 'bg-fg/5' : ''}`}
    >
      <span className="sr-only">{insight.text}</span>
      {/* The full sentence, unseen, holds the space; the part typed so far sits on top of it. */}
      <span aria-hidden="true" className="invisible">
        <Emphasized text={insight.text} />
      </span>
      <span aria-hidden="true" className={`absolute inset-0 ${compact ? 'truncate py-0.5' : 'px-2 py-1.5'}`}>
        {thinking ? (
          <span className="mt-1 block h-3 w-3/4 animate-pulse rounded bg-fg/10" />
        ) : (
          <>
            <Emphasized text={insight.text.slice(0, Math.floor(shown))} />
            {shown < insight.text.length && (
              <span className="ml-px inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse bg-violet-500" />
            )}
          </>
        )}
      </span>
    </li>
  )
}

/** Bolds the numbers in an insight, the part a reader scans for. */
function Emphasized({ text }: { text: string }) {
  return (
    <>
      {text.split(/([+−]?\d[\d,.]*(?:%| pts)?)/).map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-fg">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  )
}

function Badge({ tone, icon }: { tone: string; icon: string }) {
  return (
    <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${tone}`}>
      {icon}
    </span>
  )
}

function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
      <path d="M8 0c.4 3.9 2.1 5.6 6 6-3.9.4-5.6 2.1-6 6-.4-3.9-2.1-5.6-6-6 3.9-.4 5.6-2.1 6-6Zm5 10c.2 1.9 1 2.8 3 3-2 .2-2.8 1-3 3-.2-2-1.1-2.8-3-3 1.9-.2 2.8-1.1 3-3Z" />
    </svg>
  )
}

/* ------------------------------------------------------------------------------------------ */

function WeekPicker({ week, onChange }: { week: number; onChange: (w: number) => void }) {
  const step = (d: number) => onChange(Math.min(LAST_WEEK, Math.max(FIRST_WEEK, week + d)))
  const arrow = (d: number, label: string, path: string) => (
    <button
      type="button"
      onClick={() => step(d)}
      disabled={d < 0 ? week === FIRST_WEEK : week === LAST_WEEK}
      aria-label={label}
      className="grid size-8 place-items-center rounded-lg border border-line-strong text-muted transition hover:text-fg disabled:opacity-40"
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  )
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">Sample codebase · weekly report</p>
        <p className="mt-0.5 font-semibold text-fg">Week of {weekLabel(week)}, 2025</p>
      </div>
      <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
        {arrow(-1, 'Previous week', 'M10 3 5 8l5 5')}
        <input
          type="range"
          min={FIRST_WEEK}
          max={LAST_WEEK}
          value={week}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label="Report week"
          aria-valuetext={`Week of ${weekLabel(week)}`}
          className="h-1.5 flex-1 cursor-pointer accent-violet-500 sm:w-56 sm:flex-none"
        />
        {arrow(1, 'Next week', 'm6 3 5 5-5 5')}
      </div>
    </div>
  )
}

function KpiTile({
  label,
  series,
  week,
  unit = '',
  lowerIsBetter = false,
  className = '',
}: {
  label: string
  series: number[]
  week: number
  unit?: string
  lowerIsBetter?: boolean
  className?: string
}) {
  const value = series[week]
  const delta = value - series[Math.max(0, week - 4)]
  const good = lowerIsBetter ? delta < 0 : delta > 0
  const shown = unit === '%' ? `${value}` : value.toLocaleString('en-US')
  const change = unit === '%' ? `${Math.abs(Math.round(delta * 10) / 10)} pts` : Math.abs(delta).toLocaleString('en-US')
  return (
    <div className={`rounded-xl border border-line bg-fg/[0.02] p-3 transition duration-300 ${className}`}>
      <p className="truncate text-xs text-muted">{label}</p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-xl font-bold tabular-nums text-fg">
          {shown}
          {unit && <span className="text-sm font-semibold text-muted">{unit}</span>}
        </span>
        <span className={`font-mono text-[11px] ${good ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
          {delta >= 0 ? '▲' : '▼'} {change}
        </span>
      </div>
      <Sparkline series={series} week={week} good={good} />
    </div>
  )
}

/** The whole run of weeks, solid up to the picked one and faint after it. */
function Sparkline({ series, week, good }: { series: number[]; week: number; good: boolean }) {
  const min = Math.min(...series)
  const max = Math.max(...series)
  const x = (t: number) => (t / LAST_WEEK) * 100
  const y = (v: number) => 26 - ((v - min) / (max - min || 1)) * 22
  const path = (from: number, to: number) =>
    series
      .slice(from, to + 1)
      .map((v, i) => `${i ? 'L' : 'M'}${x(from + i)},${y(v)}`)
      .join('')
  const color = good ? 'text-emerald-500' : 'text-rose-500'
  return (
    <div className={`relative mt-2 h-7 ${color}`}>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <path d={path(0, week)} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {week < LAST_WEEK && (
          <path d={path(week, LAST_WEEK)} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <span
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current ring-2 ring-surface"
        style={{ left: `${x(week)}%`, top: `${(y(series[week]) / 30) * 100}%` }}
      />
    </div>
  )
}

/** Design system vs hand-rolled component usages, stacked. Drag across it to pick a week. */
function UsageChart({
  week,
  onWeek,
  focus,
  className = '',
}: {
  week: number
  onWeek: (w: number) => void
  focus: MetricRef | null
  className?: string
}) {
  const max = Math.max(...dialtoneUsages.map((d, t) => d + nonDialtoneUsages[t])) * 1.08
  const W = LAST_WEEK * 10
  const H = 100
  const x = (t: number) => t * 10
  const y = (v: number) => H - (v / max) * H
  const area = (top: (t: number) => number, bottom: (t: number) => number) => {
    const ts = [...Array(WEEKS).keys()]
    return `M${ts.map((t) => `${x(t)},${y(top(t))}`).join('L')}L${[...ts].reverse().map((t) => `${x(t)},${y(bottom(t))}`).join('L')}Z`
  }
  const line = (v: (t: number) => number) => `M${[...Array(WEEKS).keys()].map((t) => `${x(t)},${y(v(t))}`).join('L')}`
  const stacked = (t: number) => dialtoneUsages[t] + nonDialtoneUsages[t]
  const dim = (ref: MetricRef) => (focus === 'components' || focus === 'nonDialtone') && focus !== ref

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const t = Math.round(((e.clientX - r.left) / r.width) * LAST_WEEK)
    onWeek(Math.min(LAST_WEEK, Math.max(FIRST_WEEK, t)))
  }
  const left = `${(week / LAST_WEEK) * 100}%`

  return (
    <div className={`rounded-xl border border-line bg-fg/[0.02] p-4 transition duration-300 ${className}`}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h4 className="text-sm font-semibold text-fg">Component usages</h4>
        <Legend className="bg-emerald-500" label={`Dialtone ${dialtoneUsages[week].toLocaleString('en-US')}`} />
        <Legend className="bg-rose-400" label={`Hand-rolled ${nonDialtoneUsages[week].toLocaleString('en-US')}`} />
      </div>
      <div
        className="relative mt-4 h-36 cursor-ew-resize touch-none select-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pick(e)
        }}
        onPointerMove={(e) => e.buttons && pick(e)}
        role="img"
        aria-label={`Design system component usages grew from ${dialtoneUsages[0].toLocaleString('en-US')} to ${dialtoneUsages[LAST_WEEK].toLocaleString('en-US')} over ${WEEKS} weeks, while hand-rolled ones fell from ${nonDialtoneUsages[0].toLocaleString('en-US')} to ${nonDialtoneUsages[LAST_WEEK].toLocaleString('en-US')}, with a bump around the week of ${weekLabel(10)}.`}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} className="stroke-fg/10" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <g className={`transition-opacity duration-300 ${dim('components') ? 'opacity-25' : ''}`}>
            <path d={area((t) => dialtoneUsages[t], () => 0)} className="fill-emerald-500/25" />
            <path d={line((t) => dialtoneUsages[t])} fill="none" className="stroke-emerald-500" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
          <g className={`transition-opacity duration-300 ${dim('nonDialtone') ? 'opacity-25' : ''}`}>
            <path d={area(stacked, (t) => dialtoneUsages[t])} className="fill-rose-400/25" />
            <path d={line(stacked)} fill="none" className="stroke-rose-400" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
          {/* Weeks before the first one you can pick only give the trend its start. */}
          <rect x="0" y="0" width={x(FIRST_WEEK) - 5} height={H} className="fill-surface/50" />
        </svg>
        <div className="pointer-events-none absolute inset-y-0 w-px bg-fg/50" style={{ left }} />
        <span
          className="pointer-events-none absolute -top-2 size-2.5 -translate-x-1/2 rounded-full bg-violet-500 ring-2 ring-surface"
          style={{ left }}
        />
      </div>
      <div className="mt-2 flex justify-between font-mono text-[10px] text-subtle">
        <span>{weekLabel(0)}</span>
        <span>{weekLabel(Math.round(LAST_WEEK / 2))}</span>
        <span>{weekLabel(LAST_WEEK)}</span>
      </div>
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted tabular-nums">
      <span className={`size-2 rounded-full ${className}`} />
      {label}
    </span>
  )
}

function NewComponents({ week, className = '' }: { week: number; className?: string }) {
  const { released, adopted } = newComponentsAt(week)
  return (
    <div className={`rounded-xl border border-line bg-fg/[0.02] p-4 transition duration-300 ${className}`}>
      <h4 className="text-sm font-semibold text-fg">New components</h4>
      <p className="text-xs text-muted">
        <span className="font-semibold text-fg tabular-nums">
          {adopted.length}/{released.length}
        </span>{' '}
        released in the last two quarters are in use
      </p>
      <ul className="mt-3 space-y-1.5">
        {newComponents.map((c) => {
          const out = c.released <= week
          const used = c.adopted !== null && c.adopted <= week
          return (
            <li key={c.name} className={`flex items-center gap-2 text-xs transition-opacity ${out ? '' : 'opacity-35'}`}>
              <code className="truncate font-mono text-fg-2">{c.name}</code>
              <Status>{!out ? 'Upcoming' : used ? 'In use' : 'No usages'}</Status>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Status({ children }: { children: ReactNode }) {
  const tone =
    children === 'In use'
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
      : children === 'No usages'
        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
        : 'bg-fg/5 text-subtle'
  return <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] ${tone}`}>{children}</span>
}
