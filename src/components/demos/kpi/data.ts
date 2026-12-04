// Sample data for the design system adoption dashboard: 20 weeks of made-up metrics for a fictional
// codebase, shaped like the real reports (component, token and color adoption, lint warnings, new
// components), plus the insights written for each week.

export const WEEKS = 20
/** The first week you can pick: the insights compare each week with the one 4 weeks before. */
export const FIRST_WEEK = 4

/** What an insight talks about, so the dashboard can point at it. */
export type MetricRef = 'components' | 'nonDialtone' | 'tokens' | 'colors' | 'lint' | 'new'

export interface Insight {
  text: string
  ref: MetricRef
}

export interface WeekInsights {
  highlights: Insight[]
  lowlights: Insight[]
  nextSteps: Insight[]
}

const START = new Date(2025, 5, 2) // a Monday

export const weekLabel = (t: number) =>
  new Date(START.getTime() + t * 7 * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

/** Small, repeatable wobble so the lines don't look drawn with a ruler. */
const noise = (t: number, seed: number) => Math.sin(t * 12.9898 + seed * 78.233) * 0.5

const series = (f: (t: number, p: number) => number) =>
  Array.from({ length: WEEKS }, (_, t) => f(t, t / (WEEKS - 1)))

const round1 = (n: number) => Math.round(n * 10) / 10

/** Usages of design system components, and of hand-rolled ones (custom dropdowns, raw buttons…). */
export const dialtoneUsages = series((t, p) => Math.round(5200 + 2200 * p + noise(t, 1) * 90))
export const nonDialtoneUsages = series((t, p) => {
  // A team ships its own dropdowns around week 10, then starts moving them over.
  const bump = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 170, 260, 140, 40][t] ?? 0
  return Math.round(2300 - 650 * p + bump + noise(t, 2) * 50)
})

/** Share of UI components that come from the design system. */
export const componentCoverage = series((t) =>
  round1((dialtoneUsages[t] / (dialtoneUsages[t] + nonDialtoneUsages[t])) * 100),
)

/** Share of style values that use design tokens: steady, then a plateau in weeks 6–10. */
export const tokenAdoption = series((t) => {
  const steps = Math.min(t, 6) * 1.4 + Math.max(0, t - 10) * 1.2
  return round1(52 + steps + noise(t, 3) * 0.4)
})

/** Share of color classes that are semantic rather than hard-coded: a migration kicks in at week 13. */
export const semanticColors = series((t) => round1(40 + t * 0.7 + Math.max(0, t - 12) * 2.6 + noise(t, 4) * 0.5))

/** Lint warnings opened and fixed each week, and the total left. */
export const newWarnings = series((t) => (t === 11 ? 96 : Math.round(24 + noise(t, 5) * 22)))
export const resolvedWarnings = series((t) => Math.round(58 + noise(t, 6) * 30 + (t > 13 ? 20 : 0)))
export const totalWarnings: number[] = []
newWarnings.forEach((n, t) => totalWarnings.push((totalWarnings[t - 1] ?? 1880) + n - resolvedWarnings[t]))

/** Components released in the last two quarters: the week they shipped, and of their first usage. */
export const newComponents: { name: string; released: number; adopted: number | null }[] = [
  { name: 'dt-combobox', released: -10, adopted: 2 },
  { name: 'dt-toast', released: -6, adopted: 3 },
  { name: 'dt-skeleton', released: -4, adopted: -1 },
  { name: 'dt-datepicker', released: 2, adopted: 9 },
  { name: 'dt-chip-group', released: 5, adopted: 14 },
  { name: 'dt-banner', released: 8, adopted: null },
  { name: 'dt-split-button', released: 12, adopted: 17 },
  { name: 'dt-rich-text-editor', released: 15, adopted: null },
]

export function newComponentsAt(t: number) {
  const released = newComponents.filter((c) => c.released <= t)
  const adopted = released.filter((c) => c.adopted !== null && c.adopted <= t)
  return { released, adopted, pending: released.filter((c) => !adopted.includes(c)) }
}

const fmt = (n: number) => n.toLocaleString('en-US')
const pts = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(round1(n))} pts`

/**
 * The insights for week `t`, worded like the ones Claude wrote for the real reports: one sentence
 * each, with the numbers that back it. Every candidate gets a score for how much it matters this
 * week; each column keeps the strongest few.
 */
export function insightsFor(t: number): WeekInsights {
  const back = Math.max(0, t - 4)
  const highlights: (Insight & { score: number })[] = []
  const lowlights: (Insight & { score: number })[] = []
  const nextSteps: (Insight & { score: number })[] = []

  const coverageDelta = componentCoverage[t] - componentCoverage[back]
  if (coverageDelta > 0.5)
    highlights.push({
      ref: 'components',
      score: coverageDelta,
      text: `Dialtone now covers ${componentCoverage[t]}% of UI components, ${pts(coverageDelta)} in 4 weeks.`,
    })

  const tokenDelta = tokenAdoption[t] - tokenAdoption[back]
  if (tokenDelta > 1.5)
    highlights.push({
      ref: 'tokens',
      score: tokenDelta,
      text: `Token adoption reached ${tokenAdoption[t]}%, ${pts(tokenDelta)} since a month ago.`,
    })
  else if (t >= 8 && t <= 12) {
    lowlights.push({
      ref: 'tokens',
      score: 4,
      text: `Token adoption has stalled around ${tokenAdoption[t]}% for ${t - 6} weeks.`,
    })
    nextSteps.push({
      ref: 'tokens',
      score: 4,
      text: 'Add a lint rule that flags raw hex values, to get token adoption moving again.',
    })
  }

  const colorDelta = semanticColors[t] - semanticColors[back]
  if (colorDelta > 4)
    highlights.push({
      ref: 'colors',
      score: colorDelta,
      text: `Semantic color classes climbed to ${semanticColors[t]}% (${pts(colorDelta)}) as the color migration picked up.`,
    })
  const hardCoded = round1(100 - semanticColors[t])
  lowlights.push({
    ref: 'colors',
    score: hardCoded / 25,
    text: `${hardCoded}% of colors are still hard-coded instead of semantic classes.`,
  })
  nextSteps.push({
    ref: 'colors',
    score: hardCoded / 30,
    text: `Plan the next semantic-color sweep, starting with the screens behind the remaining ${hardCoded}%.`,
  })

  const nonDelta = nonDialtoneUsages[t] - nonDialtoneUsages[Math.max(0, t - 1)]
  if (nonDelta > 60) {
    lowlights.push({
      ref: 'nonDialtone',
      score: 6 + nonDelta / 50,
      text: `Non-Dialtone components rose by ${fmt(nonDelta)} usages this week, mostly custom dropdowns.`,
    })
    nextSteps.push({
      ref: 'nonDialtone',
      score: 6,
      text: 'Pair with the team behind the new custom dropdowns to move them to dt-combobox.',
    })
  } else if (nonDialtoneUsages[back] - nonDialtoneUsages[t] > 80)
    highlights.push({
      ref: 'nonDialtone',
      score: 3,
      text: `${fmt(nonDialtoneUsages[back] - nonDialtoneUsages[t])} hand-rolled components were replaced in the last 4 weeks.`,
    })

  if (newWarnings[t] > 60) {
    lowlights.push({
      ref: 'lint',
      score: 7,
      text: `${newWarnings[t]} new lint warnings landed this week, the most since tracking started.`,
    })
    nextSteps.push({
      ref: 'lint',
      score: 5,
      text: "Review this week's PRs that added warnings and turn the top rule into an autofix.",
    })
  } else if (resolvedWarnings[t] > newWarnings[t] * 1.8)
    highlights.push({
      ref: 'lint',
      score: (resolvedWarnings[t] - newWarnings[t]) / 15,
      text: `${resolvedWarnings[t]} lint warnings were fixed this week against ${newWarnings[t]} new ones, down to ${fmt(totalWarnings[t])}.`,
    })

  const { released, adopted, pending } = newComponentsAt(t)
  const justAdopted = newComponents.find((c) => c.adopted === t)
  if (justAdopted)
    highlights.push({
      ref: 'new',
      score: 5,
      text: `${justAdopted.name} got its first usages, ${t - justAdopted.released} weeks after release.`,
    })
  if (pending.length) {
    const oldest = pending.reduce((a, b) => (a.released <= b.released ? a : b))
    lowlights.push({
      ref: 'new',
      score: pending.length * 1.5,
      text: `${pending.length} of ${released.length} new components have no usages yet, including ${oldest.name}.`,
    })
    nextSteps.push({
      ref: 'new',
      score: pending.length * 1.2,
      text: `Demo ${oldest.name} at the next design system office hours, with a migration example.`,
    })
  } else
    highlights.push({
      ref: 'new',
      score: 2,
      text: `All ${adopted.length} components released in the last two quarters are in use.`,
    })

  nextSteps.push({
    ref: 'components',
    score: 1,
    text: `Set a ${Math.ceil(componentCoverage[t] / 5) * 5 + 5}% component coverage goal for next quarter and track it per team.`,
  })

  const top = (list: (Insight & { score: number })[]) =>
    list
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ text, ref }) => ({ text, ref }))
  return { highlights: top(highlights), lowlights: top(lowlights), nextSteps: top(nextSteps) }
}
