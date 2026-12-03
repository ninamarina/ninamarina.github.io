export function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-ink-950/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5" aria-label="Main">
        <a href="#top" className="flex items-center gap-2 font-mono text-sm font-medium text-white">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-violet-400 to-sky-400 text-xs font-bold text-ink-950">
            NR
          </span>
          <span className="hidden sm:inline">nina.repetto</span>
        </a>
        <div className="ml-auto hidden items-center gap-6 text-sm text-zinc-400 md:flex">
          <a href="#work" className="transition hover:text-white">Work</a>
          <a href="#experience" className="transition hover:text-white">Experience</a>
          <a href="#about" className="transition hover:text-white">About</a>
          <a href="#contact" className="transition hover:text-white">Contact</a>
        </div>
        <button
          type="button"
          onClick={onOpenPalette}
          className="ml-auto flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-zinc-400 transition hover:border-sky-400/40 hover:text-white md:ml-0"
        >
          <span className="text-sky-300">⌕</span>
          <span>Search</span>
          <kbd className="rounded border border-white/10 bg-ink-900 px-1.5 font-mono text-[11px]">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        </button>
      </nav>
    </header>
  )
}
