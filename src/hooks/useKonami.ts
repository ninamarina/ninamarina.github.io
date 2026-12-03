import { useEffect, useRef } from 'react'

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

/** Calls `onMatch` when the Konami code is typed anywhere outside a text field. */
export function useKonami(onMatch: () => void) {
  const progress = useRef(0)
  const callback = useRef(onMatch)

  useEffect(() => {
    callback.current = onMatch
  }, [onMatch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, [contenteditable="true"]')) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === KONAMI[progress.current]) {
        progress.current += 1
        if (progress.current === KONAMI.length) {
          progress.current = 0
          callback.current()
        }
      } else {
        progress.current = key === KONAMI[0] ? 1 : 0
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
