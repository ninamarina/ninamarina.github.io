import type { ThemePreference } from '../hooks/useTheme'
import { isMac } from '../lib/platform'
import { ThemeToggle } from './ThemeToggle'

export function Nav({
  onOpenPalette,
  theme,
  onThemeChange,
}: {
  onOpenPalette: () => void
  theme: ThemePreference
  onThemeChange: (t: ThemePreference) => void
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5" aria-label="Main">
        <a href="#top" className="flex items-center gap-2 font-mono text-sm font-medium text-fg">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-violet-400 to-sky-400 text-xs font-bold text-ink-950">
            NR
          </span>
          <span className="hidden sm:inline">nina.repetto</span>
        </a>
        <div className="ml-auto hidden items-center gap-6 text-sm text-muted md:flex">
          <a href="#work" className="transition hover:text-fg">Work</a>
          <a href="#experience" className="transition hover:text-fg">Experience</a>
          <a href="#about" className="transition hover:text-fg">About</a>
          <a href="#contact" className="transition hover:text-fg">Contact</a>
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ThemeToggle value={theme} onChange={onThemeChange} />
          <button
            type="button"
            onClick={onOpenPalette}
            className="group flex items-center gap-3 rounded-lg border border-line-strong bg-fg/5 px-3 py-1.5 text-sm text-muted transition hover:border-sky-400/40 hover:text-fg"
          >
            <svg viewBox="0 0 24 24" className="size-4 text-subtle transition group-hover:text-fg" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m20 20-4.4-4.4" />
            </svg>
            <span className="hidden sm:inline">Search</span>
            <kbd className="rounded border border-line-strong bg-surface px-1.5 font-mono text-[11px]">
              {isMac ? '⌘' : 'Ctrl'} K
            </kbd>
          </button>
        </div>
      </nav>
    </header>
  )
}
