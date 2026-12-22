/** Reads the user's reduced-motion preference at call time (not reactive). */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
