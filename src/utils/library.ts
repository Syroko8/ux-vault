import { CATEGORIES } from '../data/seedData'
import type { CategoryId, VaultItem, VaultLibrary } from '../schemas/vaultSchema'

/** Pure, immutable library transforms. Each returns a new value and never mutates its input. */

export function countByCategory(items: VaultItem[]): Record<CategoryId, number> {
  return Object.fromEntries(
    CATEGORIES.map((c) => [c.id, items.filter((i) => i.category === c.id).length]),
  ) as Record<CategoryId, number>
}

export function itemsInCategory(items: VaultItem[], category: CategoryId): VaultItem[] {
  return items.filter((i) => i.category === category)
}

/** Looks up an entry by id; an `undefined` id never matches. */
export function findItem(items: VaultItem[], id: string | undefined): VaultItem | undefined {
  return id === undefined ? undefined : items.find((item) => item.id === id)
}

/** Appends an already-validated tag to a category's tag list. */
export function withTag(
  library: VaultLibrary,
  category: CategoryId,
  tag: string,
): VaultLibrary {
  return {
    ...library,
    tagsByCategory: {
      ...library.tagsByCategory,
      [category]: [...library.tagsByCategory[category], tag],
    },
  }
}

export function withFavoriteToggled(library: VaultLibrary, itemId: string): VaultLibrary {
  return {
    ...library,
    items: library.items.map((i) =>
      i.id === itemId ? { ...i, favorite: !i.favorite } : i,
    ),
  }
}

/** `update` replaces the entry with the same id in place; `create` prepends it. */
export function withItemSaved(
  library: VaultLibrary,
  item: VaultItem,
  mode: 'create' | 'update',
): VaultLibrary {
  return {
    ...library,
    items:
      mode === 'update'
        ? library.items.map((i) => (i.id === item.id ? item : i))
        : [item, ...library.items],
  }
}

export function withoutItem(library: VaultLibrary, itemId: string): VaultLibrary {
  return {
    ...library,
    items: library.items.filter((i) => i.id !== itemId),
  }
}

export interface ItemFilters {
  query: string
  tag: string
  favorite: boolean
}

/** Every searchable field of an entry, including its category-specific ones, joined and lowercased. */
function searchableText(item: VaultItem): string {
  return [
    item.title,
    item.description,
    ...item.tags,
    item.category === 'skills' ? item.filename : '',
    item.category === 'palettes' ? item.colors.join(' ') : '',
    item.category === 'typography' ? `${item.googleFont} ${item.pairing}` : '',
  ]
    .join(' ')
    .toLowerCase()
}

/** Applies the starred, tag and search filters; the query is trimmed and lowercased once. */
export function filterItems(items: VaultItem[], filters: ItemFilters): VaultItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase()
  return items.filter((item) => {
    if (filters.favorite && !item.favorite) return false
    if (filters.tag && !item.tags.includes(filters.tag)) return false
    if (!normalizedQuery) return true
    return searchableText(item).includes(normalizedQuery)
  })
}
