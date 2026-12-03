import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { profile, projects } from '../data/content'

interface Command {
  id: string
  label: string
  group: 'Navigate' | 'Projects' | 'Links' | 'Secret'
  hint: string
  keywords?: string
  /** Only shown when the query matches one of its keywords. */
  secret?: boolean
  run: () => void
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
const openLink = (href: string) => window.open(href, '_blank', 'noopener,noreferrer')

// A small take on the Admin global search: fuzzy-ish filtering, keyboard navigation, grouped results.
interface PaletteProps {
  onClose: () => void
  onOpenProject: (id: string) => void
  onOpenMili: () => void
}

export function CommandPalette({ open, ...props }: PaletteProps & { open: boolean }) {
  // Mounting the body only while open resets its query and selection each time.
  return <AnimatePresence>{open && <PaletteBody {...props} />}</AnimatePresence>
}

function PaletteBody({ onClose, onOpenProject, onOpenMili }: PaletteProps) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const commands = useMemo<Command[]>(
    () => [
      { id: 'work', label: 'Selected work', group: 'Navigate', hint: 'Section', run: () => scrollTo('work') },
      { id: 'experience', label: 'Experience', group: 'Navigate', hint: 'Section', keywords: 'timeline career', run: () => scrollTo('experience') },
      { id: 'about', label: 'About & skills', group: 'Navigate', hint: 'Section', keywords: 'skills languages', run: () => scrollTo('about') },
      { id: 'contact', label: 'Contact', group: 'Navigate', hint: 'Section', keywords: 'hire email', run: () => scrollTo('contact') },
      ...projects.map<Command>((p) => ({
        id: `project-${p.id}`,
        label: p.title,
        group: 'Projects',
        hint: p.company,
        keywords: `${p.team} ${p.stack.join(' ')}`,
        run: () => onOpenProject(p.id),
      })),
      { id: 'linkedin', label: 'LinkedIn', group: 'Links', hint: '↗', run: () => openLink(profile.links.linkedin) },
      { id: 'github', label: 'GitHub', group: 'Links', hint: '↗', run: () => openLink(profile.links.github) },
      {
        id: 'mili',
        label: '🐈 Meet Mili',
        group: 'Secret',
        hint: 'you found it!',
        keywords: 'cat cats mili gato gata michi kitty',
        secret: true,
        run: onOpenMili,
      },
    ],
    [onOpenProject, onOpenMili],
  )

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length) return commands.filter((c) => !c.secret)
    return commands.filter((c) => {
      if (c.secret) return terms.some((t) => t.length >= 3 && c.keywords?.split(' ').some((k) => k.startsWith(t)))
      const haystack = `${c.label} ${c.hint} ${c.group} ${c.keywords ?? ''}`.toLowerCase()
      return terms.every((t) => haystack.includes(t))
    })
  }, [commands, query])

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const run = (c: Command | undefined) => {
    if (!c) return
    onClose()
    c.run()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(results[active])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  let lastGroup = ''

  return (
    <>

        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search the portfolio"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-ink-800/95 shadow-2xl shadow-sky-500/10"
          >
            <div className="flex items-center gap-3 border-b border-white/5 px-4">
              <span className="text-lg text-sky-300">⌕</span>
              <input
                ref={inputRef}
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={onKeyDown}
                placeholder="Search projects, sections, tech…"
                className="h-14 flex-1 bg-transparent text-white placeholder:text-zinc-500 focus:outline-none"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-results"
                aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
              />
              <kbd className="rounded border border-white/10 px-1.5 font-mono text-[11px] text-zinc-400">esc</kbd>
            </div>
            <ul ref={listRef} id="palette-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-zinc-500">No results for “{query}”</li>
              )}
              {results.map((c, i) => {
                const header = c.group !== lastGroup ? c.group : null
                lastGroup = c.group
                return (
                  <li key={c.id} role="presentation">
                    {header && (
                      <p className="px-3 pt-3 pb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                        {header}
                      </p>
                    )}
                    <div
                      id={`cmd-${c.id}`}
                      role="option"
                      aria-selected={i === active}
                      data-active={i === active}
                      onMouseMove={() => setActive(i)}
                      onClick={() => run(c)}
                      className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm ${
                        i === active ? 'bg-sky-400/10 text-white' : 'text-zinc-300'
                      }`}
                    >
                      <span className="truncate">{c.label}</span>
                      <span className="shrink-0 text-xs text-zinc-500">{c.hint}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="flex gap-4 border-t border-white/5 px-4 py-2 font-mono text-[11px] text-zinc-500">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span className="ml-auto">inspired by the Admin global search I worked on</span>
            </div>
          </motion.div>
        </motion.div>
    </>

  )
}
