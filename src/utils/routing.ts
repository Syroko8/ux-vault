import type { CategoryId } from '../schemas/vaultSchema'
import { isRouteView, type RouteView } from '../types/routing'

/** The current location hash without its leading `#`. */
export function readHash(): string {
  return location.hash.slice(1)
}

/** Maps a raw hash to a renderable view; unknown hashes (including `categories`) fall back to the overview. */
export function resolveView(hash: string): RouteView {
  return isRouteView(hash) ? hash : 'overview'
}

/** The category preselected in the Add form: the current workspace, or typography from the overview. */
export function defaultFormCategory(view: RouteView): CategoryId {
  return view === 'overview' ? 'typography' : view
}
