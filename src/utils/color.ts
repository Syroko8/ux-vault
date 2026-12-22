import type { Theme } from '../schemas/vaultSchema'

/** The built-in accent, tuned per theme. */
export const orange = (theme: Theme) => (theme === 'light' ? '#FF5A36' : '#FF6B4A')

export const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function luminance(channels: number[]) {
  return channels
    .map((n) => n / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0)
}

function contrastRatio(a: number[], b: number[]) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

function foreground(raw: string, backgrounds: string[], toward: number) {
  const actual = backgrounds.map(rgb)
  for (let step = 0; step <= 100; step++) {
    const mix = rgb(raw).map((n) => Math.round(n + ((toward - n) * step) / 100))
    if (actual.every((bg) => contrastRatio(mix, bg) >= 4.5)) {
      return `rgb(${mix.join(' ')})`
    }
  }
  return toward === 0 ? '#000000' : '#FFFFFF'
}

export function accentTokens(raw: string, theme: Theme): Record<string, string> {
  const channels = rgb(raw)
  return {
    '--accent-raw': raw,
    '--accent-ink': foreground(
      raw,
      theme === 'light'
        ? ['#EEEAE3', '#FFFFFF', '#F7F4EE']
        : ['#09090B', '#151519', '#202026'],
      theme === 'light' ? 0 : 255,
    ),
    '--accent-on':
      contrastRatio(channels, [0, 0, 0]) >= contrastRatio(channels, [255, 255, 255])
        ? '#000000'
        : '#FFFFFF',
    '--accent-hero': foreground(raw, ['#0D0D0F', '#242225'], 255),
  }
}
