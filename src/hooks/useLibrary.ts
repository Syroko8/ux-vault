import { useState } from 'react'
import {
  createNewTagSchema,
  type CategoryId,
  type VaultItem,
  type VaultLibrary,
} from '../schemas/vaultSchema'
import type { NotifyFn } from '../utils/clipboard'
import { readLibrary } from '../utils/hydration'
import {
  withFavoriteToggled,
  withItemSaved,
  withTag,
  withoutItem,
} from '../utils/library'
import { libraryKey, writeLocal } from '../utils/storage'

interface LibraryOptions {
  notify: NotifyFn
}

interface LibraryApi {
  library: VaultLibrary
  /** Validates and adds a category tag. Returns an error message, or `null` on success. */
  addTag: (category: CategoryId, input: string) => string | null
  toggleFavorite: (item: VaultItem) => void
  /** `update` replaces the entry with the same id; `create` prepends it. */
  saveItem: (item: VaultItem, mode: 'create' | 'update') => void
  deleteItem: (itemId: string) => void
}

/**
 * The persisted vault library and its change actions. Every change writes to localStorage and
 * announces itself; if storage is unavailable the change still applies for this session.
 *
 * Actions derive the next library from the current render's value (not a state updater), so
 * the write and the announcement happen once per action, outside any updater.
 */
export function useLibrary({ notify }: LibraryOptions): LibraryApi {
  const [library, setLibrary] = useState<VaultLibrary>(readLibrary)

  function persist(next: VaultLibrary, message: string) {
    setLibrary(next)
    notify(
      writeLocal(libraryKey, JSON.stringify(next))
        ? message
        : `${message}. Browser storage is unavailable; changes last for this session.`,
    )
  }

  function addTag(category: CategoryId, input: string): string | null {
    const existing = library.tagsByCategory[category]
    const parsed = createNewTagSchema(existing).safeParse(input)
    if (!parsed.success) {
      return parsed.error.issues[0]?.message ?? 'Enter a valid tag name.'
    }
    persist(withTag(library, category, parsed.data), `Added ${parsed.data}`)
    return null
  }

  function toggleFavorite(item: VaultItem) {
    persist(
      withFavoriteToggled(library, item.id),
      item.favorite ? 'Removed from favorites' : 'Added to favorites',
    )
  }

  function saveItem(item: VaultItem, mode: 'create' | 'update') {
    persist(
      withItemSaved(library, item, mode),
      mode === 'update' ? 'Entry updated' : 'Entry added',
    )
  }

  function deleteItem(itemId: string) {
    persist(withoutItem(library, itemId), 'Entry deleted')
  }

  return { library, addTag, toggleFavorite, saveItem, deleteItem }
}
