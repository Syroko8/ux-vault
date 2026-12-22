import { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react'
import { CATEGORIES_ANCHOR_ID, VIEW_TITLE_ID } from '../constants/dom'
import type { RouteView } from '../types/routing'
import { prefersReducedMotion } from '../utils/motion'
import { readHash, resolveView } from '../utils/routing'

interface RouteState {
  /** The raw hash without `#`; may be a pseudo-route such as `categories`. */
  hash: string
  /**
   * Whether this route change came from the user (hashchange or re-clicking the current link)
   * and should move focus. `false` only for the initial page load.
   */
  focus: boolean
}

interface HashRouteOptions {
  /** Runs on every `hashchange` (browser navigation, links, back/forward). */
  onNavigate: () => void
}

interface HashRouteApi {
  view: RouteView
  /** Re-runs focus handling when `id` is already the current hash (a same-page link click). */
  reselect: (id: string) => void
}

/** Moves focus to the categories section and scrolls it into view. */
function focusCategoriesAnchor(animate: boolean) {
  const target = document.getElementById(CATEGORIES_ANCHOR_ID)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ behavior: animate ? 'smooth' : 'instant' })
}

/** Moves focus to the view's title and jumps to the top of the page. */
function focusViewTitleAtTop() {
  document.getElementById(VIEW_TITLE_ID)?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

/**
 * Hash-based router: tracks `location.hash`, resolves it to a view, and moves focus/scroll after
 * navigation. The `#categories` pseudo-route renders the overview and scrolls to its category
 * section, even on initial load (instantly, without focus-driven animation).
 */
export function useHashRoute({ onNavigate }: HashRouteOptions): HashRouteApi {
  const [route, setRoute] = useState<RouteState>(() => ({
    hash: readHash(),
    focus: false,
  }))

  // Always calls the latest `onNavigate` without re-subscribing the listener.
  const handleNavigate = useEffectEvent(onNavigate)

  useEffect(() => {
    function handleHash() {
      setRoute({ hash: readHash(), focus: true })
      handleNavigate()
    }
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [])

  useLayoutEffect(() => {
    if (route.hash === CATEGORIES_ANCHOR_ID) {
      focusCategoriesAnchor(route.focus && !prefersReducedMotion())
      return
    }
    if (route.focus) focusViewTitleAtTop()
  }, [route])

  function reselect(id: string) {
    if (location.hash === `#${id}`) {
      setRoute({ hash: id, focus: true })
    }
  }

  return { view: resolveView(route.hash), reselect }
}
