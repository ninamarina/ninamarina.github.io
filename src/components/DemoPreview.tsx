import type { ReactNode } from 'react'
import type { DemoKind } from '../data/content'

// Static, decorative previews shown on project cards until each interactive demo is built.
export function DemoPreview({ kind }: { kind: DemoKind }) {
  switch (kind) {
    case 'canvas':
      return <CanvasPreview />
    case 'mindmap':
      return <MindMapPreview />
    case 'kpi':
      return <KpiPreview />
    case 'crawler':
      return <CrawlerPreview />
    case 'search':
      return <SearchPreview />
    case 'versions':
      return <VersionsPreview />
  }
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="bg-dots relative h-full min-h-44 overflow-hidden rounded-xl border border-line bg-surface"
    >
      {children}
    </div>
  )
}

function CanvasPreview() {
  const stickies = [
    { x: 40, y: 34, c: '#fde68a', t: 'Idea' },
    { x: 230, y: 34, c: '#a5f3fc', t: 'Research' },
    { x: 230, y: 140, c: '#fbcfe8', t: 'Ship it' },
  ]
  return (
    <Frame>
      <svg className="absolute inset-0 h-full w-full text-amber-500 dark:text-amber-400" viewBox="0 0 380 220" preserveAspectRatio="xMidYMid meet">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
        <path d="M130 64 H180 V64 H226" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="animate-dash" markerEnd="url(#arrow)" />
        <path d="M275 96 V136" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="animate-dash" markerEnd="url(#arrow)" />
        <path d="M85 96 V170 H226" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" className="animate-dash" markerEnd="url(#arrow)" />
        {stickies.map((s) => (
          <g key={s.t} transform={`translate(${s.x} ${s.y})`}>
            <rect width="90" height="60" rx="6" fill={s.c} />
            <text x="12" y="34" fontSize="13" fontWeight="600" fill="#1c1917" fontFamily="Inter, sans-serif">
              {s.t}
            </text>
          </g>
        ))}
      </svg>
      <div className="absolute bottom-3 right-3 flex gap-1 rounded-lg border border-line-strong bg-surface/90 p-1 font-mono text-[11px] text-muted">
        <span className="rounded px-1.5">−</span>
        <span className="rounded bg-fg/5 px-1.5 text-fg-2">100%</span>
        <span className="rounded px-1.5">+</span>
      </div>
    </Frame>
  )
}

function MindMapPreview() {
  const branches = [
    { x: 40, y: 40, t: 'Users' },
    { x: 40, y: 160, t: 'Goals' },
    { x: 250, y: 40, t: 'Risks' },
    { x: 250, y: 160, t: 'Ideas' },
  ]
  return (
    <Frame>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 340 220" preserveAspectRatio="xMidYMid meet">
        {branches.map((b) => (
          <path
            key={b.t}
            d={`M170 110 C ${b.x < 170 ? 130 : 210} 110, ${b.x < 170 ? 130 : 210} ${b.y + 12}, ${b.x < 170 ? b.x + 60 : b.x} ${b.y + 12}`}
            fill="none"
            stroke="#fb7185"
            strokeWidth="2"
          />
        ))}
        <rect x="125" y="94" width="90" height="32" rx="16" fill="#fb7185" />
        <text x="170" y="115" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1c1917" fontFamily="Inter, sans-serif">
          Launch
        </text>
        {branches.map((b) => (
          <g key={b.t} transform={`translate(${b.x} ${b.y})`}>
            <rect width="60" height="24" rx="12" className="fill-surface" stroke="#fb7185" strokeOpacity=".6" />
            <text x="30" y="16" textAnchor="middle" fontSize="11" className="fill-rose-700 dark:fill-rose-200" fontFamily="Inter, sans-serif">
              {b.t}
            </text>
          </g>
        ))}
      </svg>
    </Frame>
  )
}

function KpiPreview() {
  const bars = [38, 46, 44, 58, 63, 71, 78, 84]
  return (
    <Frame>
      <div className="absolute inset-0 flex flex-col p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted">Component adoption</span>
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300">▲ +12%</span>
        </div>
        <span className="mt-1 text-2xl font-bold text-fg">84%</span>
        <div className="mt-auto flex h-20 items-end gap-1.5">
          {bars.map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}%` }}
              className={`flex-1 rounded-t ${i === bars.length - 1 ? 'bg-emerald-400' : 'bg-emerald-400/30'}`}
            />
          ))}
        </div>
        <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-400/10 dark:border-emerald-400/20 dark:bg-emerald-400/5 px-2.5 py-1.5 text-[11px] text-emerald-900 dark:text-emerald-100">
          ✦ AI insight: 3 teams still use custom buttons
        </div>
      </div>
    </Frame>
  )
}

function CrawlerPreview() {
  const rows = [
    { url: 'acme.dev/', depth: 0, checked: true, state: 'synced' },
    { url: '/pricing', depth: 1, checked: true, state: 'synced' },
    { url: '/docs', depth: 1, checked: true, state: 'syncing' },
    { url: '/docs/getting-started', depth: 2, checked: true, state: 'pending' },
    { url: '/blog', depth: 1, checked: false, state: 'skipped' },
    { url: '/careers', depth: 1, checked: true, state: 'error' },
  ] as const
  const pill = {
    synced: 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300',
    syncing: 'bg-amber-400/10 text-amber-700 dark:text-amber-300 animate-pulse',
    pending: 'bg-fg/5 text-muted',
    skipped: 'bg-fg/5 text-subtle',
    error: 'bg-rose-400/10 text-rose-700 dark:text-rose-300',
  }
  return (
    <Frame>
      <div className="absolute inset-0 p-4">
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-3 py-1.5 font-mono text-xs text-fg-2">
          <span className="text-violet-700 dark:text-violet-300">↻</span> https://acme.dev/sitemap.xml
        </div>
        <ul className="space-y-1.5 font-mono text-xs">
          {rows.map((r) => (
            <li key={r.url} className="flex items-center gap-2" style={{ paddingLeft: r.depth * 16 }}>
              <span
                className={`grid size-3.5 place-items-center rounded-[4px] border text-[9px] ${
                  r.checked ? 'border-violet-400 bg-violet-400 text-ink-950' : 'border-faint'
                }`}
              >
                {r.checked ? '✓' : ''}
              </span>
              <span className={r.checked ? 'text-fg-2' : 'text-subtle line-through'}>{r.url}</span>
              <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${pill[r.state]}`}>{r.state}</span>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  )
}

function SearchPreview() {
  return (
    <Frame>
      <div className="absolute inset-x-6 top-6 rounded-xl border border-line-strong bg-surface/95 shadow-2xl shadow-sky-500/10">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 text-sm text-fg-2">
          <span className="text-sky-700 dark:text-sky-300">⌕</span> users
          <span className="ml-0.5 h-4 w-px animate-pulse bg-sky-300" />
          <kbd className="ml-auto rounded border border-line-strong px-1.5 font-mono text-[10px] text-muted">esc</kbd>
        </div>
        <ul className="p-1.5 text-xs">
          <li className="flex justify-between rounded-md bg-sky-400/10 px-2.5 py-1.5 text-sky-900 dark:text-sky-100">
            Users <span className="text-subtle">Settings › People</span>
          </li>
          <li className="flex justify-between px-2.5 py-1.5 text-muted">
            User labels <span className="text-faint">Settings › People</span>
          </li>
          <li className="flex justify-between px-2.5 py-1.5 text-muted">
            Export users <span className="text-faint">Action</span>
          </li>
        </ul>
      </div>
    </Frame>
  )
}

function VersionsPreview() {
  const versions = [
    { v: 'v4', label: 'Draft', note: 'Edited 2 min ago', cls: 'bg-amber-400/10 text-amber-700 dark:text-amber-300' },
    { v: 'v3', label: 'Published', note: 'Live in routing', cls: 'bg-emerald-400/10 text-emerald-700 dark:text-emerald-300' },
    { v: 'v2', label: 'Archived', note: 'Added guardrails', cls: 'bg-fg/5 text-muted' },
  ]
  return (
    <Frame>
      <ol className="absolute inset-0 space-y-3 p-4">
        {versions.map((x, i) => (
          <li key={x.v} className="relative flex items-center gap-3 pl-5">
            <span className={`absolute left-0 size-2.5 rounded-full ${i === 1 ? 'bg-emerald-400' : 'bg-violet-400/60'}`} />
            {i < versions.length - 1 && <span className="absolute left-[4.5px] top-4 h-6 w-px bg-fg/10" />}
            <span className="font-mono text-xs text-fg-2">{x.v}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${x.cls}`}>{x.label}</span>
            <span className="ml-auto text-[11px] text-subtle">{x.note}</span>
          </li>
        ))}
      </ol>
    </Frame>
  )
}
