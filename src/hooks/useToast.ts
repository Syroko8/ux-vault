import { useEffect, useRef, useState } from 'react'
import type { NotifyFn } from '../utils/clipboard'

/** How long a status message stays visible before it clears itself. */
const TOAST_DURATION_MS = 3800

interface ToastApi {
  /** The current status message; empty when nothing is shown. */
  toast: string
  /** Shows a message, replacing (and restarting the timer of) any message already showing. */
  notify: NotifyFn
}

/** A single app-wide status message that auto-clears after {@link TOAST_DURATION_MS}. */
export function useToast(): ToastApi {
  const [toast, setToast] = useState('')
  const timerRef = useRef(0)

  // Cancel a pending auto-clear on unmount so it never sets state on an unmounted tree.
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function notify(message: string) {
    window.clearTimeout(timerRef.current)
    setToast(message)
    timerRef.current = window.setTimeout(() => setToast(''), TOAST_DURATION_MS)
  }

  return { toast, notify }
}
