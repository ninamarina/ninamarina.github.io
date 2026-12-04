import type { DemoKind } from '../../data/content'
import { CanvasDemo } from './CanvasDemo'
import { KpiDemo } from './KpiDemo'
import { MindMapDemo } from './MindMapDemo'

export function LiveDemo({
  kind,
  variant,
  onActivate,
}: {
  kind: DemoKind
  variant: 'card' | 'dialog'
  /** Card only: a plain click on the canvas (see DemoShell). */
  onActivate?: () => void
}) {
  if (kind === 'kpi') return <KpiDemo variant={variant} />
  return kind === 'mindmap' ? (
    <MindMapDemo variant={variant} onActivate={onActivate} />
  ) : (
    <CanvasDemo variant={variant} onActivate={onActivate} />
  )
}
