import { CATEGORIES, DEFAULT_TAGS, SAMPLE_ITEMS } from '../data/seedData'
import {
  StoredAccentSchema,
  VaultLibrarySchema,
  normalizeHex,
  type AccentPreference,
  type Theme,
  type VaultLibrary,
} from '../schemas/vaultSchema'

export const accentKey = 'forma_ux_accent_v1'
export const themeKey = 'forma_ux_theme_v2'
export const libraryKey = 'forma_ux_library_v2'

export const orange = (theme: Theme) => (theme === 'light' ? '#FF5A36' : '#FF6B4A')

export function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function createSampleLibrary(): VaultLibrary {
  return {
    items: structuredClone(SAMPLE_ITEMS),
    tagsByCategory: structuredClone(DEFAULT_TAGS),
  }
}

/** Safely hydrates the library from localStorage using Zod validation. */
export function readLibrary(): VaultLibrary {
  try {
    const raw = JSON.parse(readLocal(libraryKey) ?? 'null')
    const parsed = VaultLibrarySchema.safeParse(raw)
    if (parsed.success) {
      const tagsByCategory = structuredClone(DEFAULT_TAGS)
      for (const { id } of CATEGORIES) {
        const storedTags = parsed.data.tagsByCategory[id]
        tagsByCategory[id] = [...new Set<string>(storedTags)]
      }
      return { items: parsed.data.items, tagsByCategory }
    }
  } catch {
    /* fallback to curated sample data when localStorage is empty or malformed */
  }
  return createSampleLibrary()
}

/** Safely hydrates user accent color settings from localStorage using Zod validation. */
export function readAccent(): AccentPreference {
  try {
    const raw = JSON.parse(readLocal(accentKey) ?? 'null')
    const parsed = StoredAccentSchema.safeParse(raw)
    if (parsed.success) {
      const custom = [
        ...new Set<string>(
          parsed.data.custom
            .map(normalizeHex)
            .filter(
              (hex): hex is string =>
                !!hex && hex !== orange('light') && hex !== orange('dark'),
            ),
        ),
      ]
      const selected = normalizeHex(parsed.data.selected)
      return {
        selected: selected && custom.includes(selected) ? selected : 'orange',
        custom,
      }
    }
  } catch {
    /* malformed preferences */
  }
  return { selected: 'orange', custom: [] }
}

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
