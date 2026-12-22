import { CATEGORIES, DEFAULT_TAGS, SAMPLE_ITEMS } from '../data/seedData'
import {
  StoredAccentSchema,
  VaultLibrarySchema,
  normalizeHex,
  type AccentPreference,
  type VaultLibrary,
} from '../schemas/vaultSchema'
import { orange } from './color'
import { accentKey, libraryKey, readLocal } from './storage'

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
