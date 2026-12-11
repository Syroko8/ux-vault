export const defaultSpecimen = 'The quick brown fox jumps over the lazy dog · 0123'

export function fontFamily(name: string): string {
  return `${JSON.stringify(name)}, sans-serif`
}

const PRELOADED_FONTS = new Set([
  'Syne',
  'Plus Jakarta Sans',
  'Instrument Serif',
  'JetBrains Mono',
])

/** Dynamically injects a Google Fonts stylesheet if the font is not already preloaded. */
export function loadFont(name: string): void {
  const trimmed = name.trim()
  if (PRELOADED_FONTS.has(trimmed) || !/^[\p{L}\p{N} .-]{1,80}$/u.test(trimmed)) {
    return
  }
  const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(trimmed)}&display=swap`
  const alreadyLoaded = Array.from(
    document.querySelectorAll('link[rel="stylesheet"]'),
  ).some((el) => el.getAttribute('href') === href)
  if (alreadyLoaded) return

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}
