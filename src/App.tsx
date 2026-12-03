import { useCallback, useEffect, useState } from 'react'
import { About } from './components/About'
import { CommandPalette } from './components/CommandPalette'
import { Contact } from './components/Contact'
import { Experience } from './components/Experience'
import { Hero } from './components/Hero'
import { MiliGallery, MiliWalk } from './components/Mili'
import { Nav } from './components/Nav'
import { ProjectDialog } from './components/ProjectDialog'
import { Projects } from './components/Projects'
import { projects } from './data/content'
import { useKonami } from './hooks/useKonami'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [theme, setTheme] = useTheme()
  const [projectId, setProjectId] = useState<string | null>(null)

  const openProject = useCallback((id: string) => setProjectId(id), [])
  const closeProject = useCallback(() => setProjectId(null), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const [miliOpen, setMiliOpen] = useState(false)
  const [miliWalking, setMiliWalking] = useState(false)
  const openMili = useCallback(() => setMiliOpen(true), [])
  const closeMili = useCallback(() => setMiliOpen(false), [])
  const stopWalking = useCallback(() => setMiliWalking(false), [])
  useKonami(useCallback(() => setMiliWalking(true), []))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setProjectId(null)
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const project = projects.find((p) => p.id === projectId) ?? null

  return (
    <>
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-fg focus:px-3 focus:py-2 focus:text-bg"
      >
        Skip to work
      </a>
      <Nav onOpenPalette={() => setPaletteOpen(true)} theme={theme} onThemeChange={setTheme} />
      <main>
        <Hero />
        <Projects onOpen={openProject} />
        <Experience />
        <About />
        <Contact />
      </main>
      <ProjectDialog project={project} onClose={closeProject} />
      <CommandPalette
        open={paletteOpen}
        onClose={closePalette}
        onOpenProject={openProject}
        onOpenMili={openMili}
        theme={theme}
        onThemeChange={setTheme}
      />
      <MiliGallery open={miliOpen} onClose={closeMili} />
      <MiliWalk active={miliWalking} onDone={stopWalking} />
    </>
  )
}
