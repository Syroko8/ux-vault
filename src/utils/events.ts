import type { MouseEvent } from 'react'

/**
 * True for an unmodified primary-button click. Modified clicks (new tab, new window, download…)
 * and other buttons must fall through to the browser's default link behavior.
 */
export function isPlainLeftClick(event: MouseEvent): boolean {
  return !(
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  )
}
