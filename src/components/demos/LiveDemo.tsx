import type { DemoKind } from '../../data/content'
import { CanvasDemo } from './CanvasDemo'
import { MindMapDemo } from './MindMapDemo'

export function LiveDemo({ kind, variant }: { kind: DemoKind; variant: 'card' | 'dialog' }) {
  return kind === 'mindmap' ? <MindMapDemo variant={variant} /> : <CanvasDemo variant={variant} />
}
