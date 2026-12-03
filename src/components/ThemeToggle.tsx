import type { ReactNode } from 'react'
import type { ThemePreference } from '../hooks/useTheme'

const options: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  {
    value: 'system',
    label: 'System theme',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </>
    ),
  },
  {
    value: 'light',
    label: 'Light theme',
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
  },
  {
    value: 'dark',
    label: 'Dark theme',
    icon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
  },
]

export function ThemeToggle({ value, onChange }: { value: ThemePreference; onChange: (v: ThemePreference) => void }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div role="radiogroup" aria-label="Color theme" className="relative flex rounded-lg border border-line-strong bg-fg/5 p-0.5">
      {/* The active highlight: one box that slides under the selected option (each is size-7). */}
      <span
        aria-hidden="true"
        style={{ translate: `${index * 100}% 0` }}
        className="absolute top-0.5 left-0.5 size-7 rounded-md bg-surface shadow-sm transition-[translate] duration-300 ease-out motion-reduce:transition-none"
      />
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.label}
            title={o.label}
            onClick={() => onChange(o.value)}
            className={`relative grid size-7 place-items-center rounded-md transition-colors duration-300 ${
              active ? 'text-fg' : 'text-subtle hover:text-fg'
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {o.icon}
            </svg>
          </button>
        )
      })}
    </div>
  )
}
