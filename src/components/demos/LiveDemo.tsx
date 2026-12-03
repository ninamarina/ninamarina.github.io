import type { DemoKind } from '../../data/content'
import { CanvasDemo } from './CanvasDemo'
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
  return kind === 'mindmap' ? (
    <MindMapDemo variant={variant} onActivate={onActivate} />
  ) : (
    <CanvasDemo variant={variant} onActivate={onActivate} />
  )
}
