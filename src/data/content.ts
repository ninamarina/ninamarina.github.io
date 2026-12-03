// All portfolio copy lives here, so it can be edited without touching components.

export type Accent = 'violet' | 'sky' | 'emerald' | 'amber' | 'rose'

// Each accent pairs a light-theme class with its `dark:` counterpart.
// Classes are written out in full so Tailwind can find them.
export const accents: Record<
  Accent,
  { text: string; dot: string; chip: string; glow: string; border: string; shadow: string }
> = {
  violet: {
    text: 'text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500 dark:bg-violet-400',
    chip: 'bg-violet-500/10 text-violet-800 ring-violet-500/25 dark:bg-violet-400/10 dark:text-violet-200 dark:ring-violet-400/20',
    glow: 'from-violet-400/20 dark:from-violet-500/20',
    border: 'hover:border-violet-500/40 dark:hover:border-violet-400/40',
    shadow: 'hover:shadow-violet-500/20 dark:hover:shadow-violet-950/60',
  },
  sky: {
    text: 'text-sky-700 dark:text-sky-300',
    dot: 'bg-sky-500 dark:bg-sky-400',
    chip: 'bg-sky-500/10 text-sky-800 ring-sky-500/25 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-400/20',
    glow: 'from-sky-400/20 dark:from-sky-500/20',
    border: 'hover:border-sky-500/40 dark:hover:border-sky-400/40',
    shadow: 'hover:shadow-sky-500/20 dark:hover:shadow-sky-950/60',
  },
  emerald: {
    text: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    chip: 'bg-emerald-500/10 text-emerald-800 ring-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-400/20',
    glow: 'from-emerald-400/20 dark:from-emerald-500/20',
    border: 'hover:border-emerald-500/40 dark:hover:border-emerald-400/40',
    shadow: 'hover:shadow-emerald-500/20 dark:hover:shadow-emerald-950/60',
  },
  amber: {
    text: 'text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500 dark:bg-amber-400',
    chip: 'bg-amber-500/10 text-amber-800 ring-amber-500/25 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-400/20',
    glow: 'from-amber-400/20 dark:from-amber-500/20',
    border: 'hover:border-amber-500/40 dark:hover:border-amber-400/40',
    shadow: 'hover:shadow-amber-500/20 dark:hover:shadow-amber-950/60',
  },
  rose: {
    text: 'text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500 dark:bg-rose-400',
    chip: 'bg-rose-500/10 text-rose-800 ring-rose-500/25 dark:bg-rose-400/10 dark:text-rose-200 dark:ring-rose-400/20',
    glow: 'from-rose-400/20 dark:from-rose-500/20',
    border: 'hover:border-rose-500/40 dark:hover:border-rose-400/40',
    shadow: 'hover:shadow-rose-500/20 dark:hover:shadow-rose-950/60',
  },
}

export const profile = {
  name: 'Nina Repetto',
  role: 'Senior Software Engineer',
  location: 'Buenos Aires, Argentina',
  tagline: 'I build interfaces that make it to production.',
  intro:
    'Engineer with a taste for design and a curiosity for non-traditional frontend challenges. I build tools and experiences that make software better for both users and developers — from infinite canvases and design systems to AI-powered products.',
  links: {
    github: 'https://github.com/ninamarina',
    linkedin: 'https://www.linkedin.com/in/nina-repetto',
  },
}

export const stats = [
  { value: '14+', label: 'years writing software' },
  { value: '6', label: "years on Mural's canvas & UI" },
  { value: '3', label: 'product areas at Dialpad' },
  { value: '1', label: 'design system scaled & measured' },
]

export type DemoKind = 'canvas' | 'mindmap' | 'kpi' | 'crawler' | 'search' | 'versions'

/** Demos that run live, on their card and in the case study (the rest show a static preview). */
export const liveDemoKinds: DemoKind[] = ['canvas', 'mindmap']

export interface Project {
  id: string
  title: string
  company: string
  team: string
  period: string
  role?: string
  summary: string
  highlights: string[]
  stack: string[]
  accent: Accent
  size: 'lg' | 'md' | 'sm'
  demo?: { kind: DemoKind; label: string; status: 'live' | 'soon' }
  links?: { label: string; href: string }[]
}

export const projects: Project[] = [
  {
    id: 'canvas',
    title: 'Infinite canvas, navigation & connectors',
    company: 'Mural',
    team: 'Canvas Core',
    period: '2020 – 2023',
    summary:
      "Turned Mural's fixed-size canvas into an infinite one, made zooming and panning faster, and built orthogonal and smart connectors for diagramming.",
    highlights: [
      'Moved the canvas from a fixed size to an infinite one, keeping the option to switch back to a resizable canvas.',
      'Improved navigation and the performance of zooming, panning and nesting content inside areas.',
      'Implemented orthogonal connectors and smart connectors, making diagramming much friendlier.',
      'Participated as speaker of the Mural Arch Talks talking about CSS transforms and performance, and how linear algebra powers everyday canvas work.',
    ],
    stack: ['React', 'TypeScript', 'Canvas 2D', 'Linear algebra', 'Cucumber.js'],
    accent: 'amber',
    size: 'lg',
    demo: { kind: 'canvas', label: 'Drag the stickies around and watch each connector pick its shape', status: 'live' },
    links: [{ label: 'mural.co', href: 'https://www.mural.co' }],
  },
  {
    id: 'mindmaps',
    title: 'Mind Maps: from hackathon to production',
    company: 'Mural',
    team: 'Canvas Core',
    period: '2020 – 2023',
    role: 'Tech lead',
    summary:
      'Took Mind Maps from a hackathon prototype to a feature live in production, leading it as tech lead all the way.',
    highlights: [
      'Pitched mind maps at a Mural hackathon and built the working prototype.',
      'Turned the prototype into a roadmap as tech lead: split the work into tasks, estimated it and sequenced the releases.',
      'Shipped it as a gradual rollout behind a feature flag, with testing at every stage and monitoring before widening each step.',
      'Kept owning it after launch, maintaining the feature and iterating on it in production.',
    ],
    stack: ['React', 'TypeScript', 'Canvas 2D'],
    accent: 'rose',
    size: 'md',
    demo: { kind: 'mindmap', label: 'Build a mind map with Tab and Enter, collapse and move branches, and watch it re-layout', status: 'live' },
  },
  {
    id: 'kpi',
    title: 'Design system adoption program',
    company: 'Dialpad',
    team: 'Design Systems · Dialtone',
    period: 'Sep 2023 – Jan 2026',
    summary:
      "Built a continuous adoption program for Dialtone, Dialpad's design system — turning one-off audits into automated metrics, dashboards, trend analysis and actionable engineering feedback.",
    highlights: [
      'Defined an adoption framework covering component, utility and token usage, HTML-to-Dialtone mappings, lint warnings, bundle size and test coverage.',
      'Automated data collection and processing with GitHub Actions and Google Cloud Storage.',
      'Built and deployed the KPI dashboard and reporting pipeline on Cloud Run and GCS, with recurring data updates.',
      'Added AI-generated insights and recommendations to adoption reports to surface trends and next steps.',
      'Set up quarterly KPI reporting and documented the data-collection process.',
    ],
    stack: ['GitHub Actions', 'Google Cloud Storage', 'Cloud Run', 'Node.js', 'AI insights'],
    accent: 'emerald',
    size: 'md',
    demo: { kind: 'kpi', label: 'Explore an adoption dashboard with sample data', status: 'soon' },
    links: [{ label: 'Dialtone on GitHub', href: 'https://github.com/dialpad/dialtone' }],
  },
  {
    id: 'crawler',
    title: 'AI Receptionist knowledge base & webcrawler',
    company: 'Dialpad',
    team: 'Agentic Studio',
    period: 'Aug – Oct 2026',
    summary:
      'Built and hardened how teams feed knowledge to AI receptionists: crawl a website, preview its sitemap, pick exactly which pages to use, upload documents and follow every sync.',
    highlights: [
      'Built the v2 knowledge base and webcrawler UI.',
      'Sitemap previews with URL and subpage selection.',
      'Document uploads, sync states and contextual error handling.',
      'Made knowledge configuration more flexible and reliable for AI receptionists.',
    ],
    stack: ['Vue 3', 'TypeScript', 'AI agents', 'UX'],
    accent: 'violet',
    size: 'lg',
    demo: { kind: 'crawler', label: 'Crawl a sample site and choose pages to sync', status: 'soon' },
  },
  {
    id: 'admin',
    title: 'Admin redesign: IA, global search & microfrontend',
    company: 'Dialpad',
    team: 'Core UX',
    period: 'Feb – Jul 2026',
    summary:
      'Played a key role in redesigning the Admin experience with a clearer information architecture, global search and a more modular architecture.',
    highlights: [
      'Migrated settings from Backbone and Vue 2 into a standalone repository, loaded into the main app as a Module Federation microfrontend.',
      'Built the new Users listing: search, filters, permissions, scopes, exports, columns and deep links.',
      'Delivered department workflows such as adding numbers and faxes, payment summaries and upgrade flows.',
      'Built reusable UI components and developer tooling such as PR previews, and contributed to Claude skills.',
    ],
    stack: ['Vue 3', 'TypeScript', 'Module Federation', 'Information architecture'],
    accent: 'sky',
    size: 'lg',
    demo: { kind: 'search', label: "This site's ⌘K menu is the demo — try it", status: 'live' },
  },
  {
    id: 'versions',
    title: 'Agent authoring, versioning & publishing',
    company: 'Dialpad',
    team: 'Agentic Studio',
    period: 'Aug – Oct 2026',
    summary:
      'Made building and shipping AI agents more intuitive and reliable: version history, Last Modified visibility, guardrails and safer publishing.',
    highlights: [
      'Introduced version history and Last Modified visibility, and improved version handling.',
      'Prevented draft or unpublished agents from being selectable in routing.',
      "Added agent-level guardrails that apply across an agent's skills.",
      "Improved skill creation: kept the user's first prompt, refined assistant interactions and action descriptions.",
    ],
    stack: ['Vue 3', 'TypeScript', 'AI agents'],
    accent: 'violet',
    size: 'md',
    demo: { kind: 'versions', label: 'Publish, compare and roll back agent versions', status: 'soon' },
  },
  {
    id: 'mcp',
    title: 'Dialtone MCP server',
    company: 'Dialpad',
    team: 'Design Systems · Dialtone',
    period: 'Sep 2023 – Jan 2026',
    summary:
      "Built an MCP server that gives AI coding tools Dialtone's components, utilities and usage guidance — including its JSON docs as queryable context.",
    highlights: [
      'Lets developers ask natural-language questions about Dialtone APIs and utilities from their AI tools.',
      'Makes the right component the easiest answer, supporting adoption.',
    ],
    stack: ['MCP', 'TypeScript', 'Node.js'],
    accent: 'emerald',
    size: 'sm',
  },
  {
    id: 'tooling',
    title: 'Components, lint rules & tooling',
    company: 'Dialpad',
    team: 'Design Systems · Dialtone',
    period: 'Sep 2023 – Jan 2026',
    summary:
      'Built and maintained accessible components, lint rules that flag non-Dialtone implementations, migration scripts and UI Kit deployment infrastructure.',
    highlights: [
      'Lint rules and tooling that encourage best practices and find replaceable custom UI.',
      'Improved Popover and Tooltip top-layer handling and component behavior.',
      'Led Dialtone Next adoption work, including migration scripts and UI Kit recipes.',
      'Contributed to deployment infrastructure for publicly accessible UI Kits.',
    ],
    stack: ['Vue', 'Accessibility', 'Linting', 'CI/CD'],
    accent: 'emerald',
    size: 'sm',
    links: [{ label: 'Dialtone on GitHub', href: 'https://github.com/dialpad/dialtone' }],
  },
  {
    id: 'vue3',
    title: 'Vue 3 migration at scale',
    company: 'Dialpad',
    team: 'Cross-team',
    period: '2023 – 2026',
    summary:
      'Migrated dozens of application stores to Pinia and stabilized Vue 3 surfaces — dashboards, analytics, call review, billing — for parity with the legacy app.',
    highlights: [
      'Moved stores for users, messaging, analytics, calling, offices and more to Pinia.',
      'Stabilized Live Dashboard, Conversation History, Analytics Agent, Scorecards, Call Review and billing.',
      'Focused on regression fixing, legacy parity and production readiness.',
    ],
    stack: ['Vue 3', 'Pinia', 'TypeScript'],
    accent: 'sky',
    size: 'sm',
  },
]

export interface Experience {
  company: string
  role: string
  period: string
  description: string
  teams?: { name: string; period: string }[]
  accent: Accent
}

export const experience: Experience[] = [
  {
    company: 'Dialpad',
    role: 'Software Engineer',
    period: 'Sep 2023 – Oct 2026',
    description: 'AI-powered communications platform. Design systems, Admin experience and AI agents.',
    teams: [
      { name: 'Agentic Studio', period: 'Aug – Oct 2026' },
      { name: 'Core UX', period: 'Feb – Jul 2026' },
      { name: 'Design Systems (Dialtone)', period: 'Sep 2023 – Jan 2026' },
    ],
    accent: 'violet',
  },
  {
    company: 'Mural',
    role: 'Senior Software Engineer → Software Engineer',
    period: 'May 2017 – Jul 2023',
    description:
      'Visual collaboration platform. Started on the web UI team, then joined Canvas Core: infinite canvas, connectors and Mind Maps. Helped migrate from JavaScript to TypeScript and from a pub/sub architecture to a reactive one.',
    teams: [
      { name: 'Senior Software Engineer · Canvas Core', period: 'Jul 2020 – Jul 2023' },
      { name: 'Software Engineer · Web UI → Canvas', period: 'May 2017 – Jul 2020' },
    ],
    accent: 'amber',
  },
  {
    company: 'Freelance',
    role: 'Web Developer',
    period: 'Jul 2015 – Apr 2017',
    description: 'Designed and built responsive websites for small and medium businesses.',
    accent: 'rose',
  },
  {
    company: 'Ministerio de Economía (Buenos Aires)',
    role: '.NET Developer',
    period: 'Sep 2012 – Jun 2015',
    description: 'Features and maintenance for an internal system used by economists. C#, web services, Oracle and SQL Server.',
    accent: 'sky',
  },
]

export const skills = [
  { group: 'Frontend', items: ['React', 'Vue 3', 'TypeScript', 'Canvas 2D', 'CSS', 'Accessibility'] },
  { group: 'Architecture', items: ['Design systems', 'Module Federation', 'State management', 'Migrations'] },
  { group: 'AI & tooling', items: ['MCP servers', 'AI agents', 'Claude skills', 'Lint rules', 'GitHub Actions'] },
  { group: 'Craft', items: ['Information architecture', 'Testing', 'Code review', 'Mentoring'] },
]

export const languages = ['Spanish (native)', 'English (full professional)', 'Portuguese (limited working)']
