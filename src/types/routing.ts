import { CATEGORIES } from '../data/seedData'
import type { CategoryId } from '../schemas/vaultSchema'

/** Every view the hash router can render: the landing overview or one category workspace. */
export type RouteView = 'overview' | CategoryId

export const ROUTE_IDS: ReadonlyArray<RouteView> = [
  'overview',
  ...CATEGORIES.map((c) => c.id),
]

export function isRouteView(value: string): value is RouteView {
  return ROUTE_IDS.some((id) => id === value)
}
