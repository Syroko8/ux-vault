import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { VIEW_TITLE_ID } from '../constants/dom'
import type { OverlayState } from '../types/overlay'

interface OverlayApi {
  /** The open dialog, or `null` when none is open. */
  overlay: OverlayState | null
  /**
   * Opens a dialog and remembers `trigger` as the element to refocus on {@link close}.
   * Omitting `trigger` uses the currently focused element; passing `null` explicitly records no
   * opener (focus then falls back to the view title on close).
   */
  open: (next: OverlayState, trigger?: HTMLElement | null) => void
  /** Swaps to another dialog (e.g. inspect → edit) while keeping the original opener. */
  switchTo: (next: OverlayState) => void
  /** Closes the dialog and returns focus to its opener (or the view title if it is gone). */
  close: () => void
  /**
   * Closes the dialog WITHOUT restoring focus, for navigation, where the route's own focus
   * handling takes over. Stable across renders so a once-subscribed listener can call it.
   */
  dismiss: () => void
}

/**
 * Single-dialog state machine with opener tracking and focus restoration.
 *
 * Its layout effect is independent of the route focus effect: focus is only restored after
 * {@link OverlayApi.close}, and no route change can happen in the same commit (route changes
 * come from `hashchange` or navbar links, which a modal `<dialog>` makes unreachable).
 */
export function useOverlay(): OverlayApi {
  const [overlay, setOverlay] = useState<OverlayState | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const restoreFocusRef = useRef(false)

  useLayoutEffect(() => {
    if (overlay || !restoreFocusRef.current) return
    restoreFocusRef.current = false
    const previousTrigger = openerRef.current
    if (previousTrigger?.isConnected && previousTrigger.getClientRects().length) {
      previousTrigger.focus()
    } else {
      document.getElementById(VIEW_TITLE_ID)?.focus({ preventScroll: true })
    }
  }, [overlay])

  function open(
    next: OverlayState,
    trigger: HTMLElement | null = document.activeElement as HTMLElement | null,
  ) {
    openerRef.current = trigger
    setOverlay(next)
  }

  function switchTo(next: OverlayState) {
    setOverlay(next)
  }

  function close() {
    restoreFocusRef.current = true
    setOverlay(null)
  }

  const dismiss = useCallback(() => setOverlay(null), [])

  return { overlay, open, switchTo, close, dismiss }
}
