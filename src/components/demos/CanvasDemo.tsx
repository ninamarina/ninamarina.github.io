import { ConnectorsScene, sampleBoard } from '../../canvas/connectorsScene'
import { isMac } from '../../lib/platform'
import { DemoShell } from './DemoShell'

/** Interactive demo: drag stickies, pan and zoom, and watch each connector pick the shape that fits. */
export function CanvasDemo({ variant = 'dialog', onActivate }: { variant?: 'dialog' | 'card'; onActivate?: () => void }) {
  return (
    <DemoShell
      variant={variant}
      onActivate={onActivate}
      cardZoom={0.25}
      label="Interactive canvas with eight stickies joined by connectors. Drag stickies with a mouse or touch; arrow keys pan, plus and minus zoom, 0 fits everything in view."
      hint={
        variant === 'card'
          ? `Drag stickies · drag to pan · ${isMac ? '⌘' : 'Ctrl'} + scroll or pinch to zoom`
          : 'Drag stickies · drag the background to pan · scroll or pinch to zoom'
      }
      createScene={(portrait) => {
        const { stickies, connectors } = sampleBoard({ portrait })
        return new ConnectorsScene(stickies, connectors)
      }}
    />
  )
}
