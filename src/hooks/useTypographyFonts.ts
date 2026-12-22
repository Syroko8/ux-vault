import { useEffect } from 'react'
import type { VaultItem } from '../schemas/vaultSchema'
import { loadFont } from '../utils/fonts'

/**
 * Loads the Google Font of every typography entry. Re-runs whenever the item list changes;
 * `loadFont` skips preloaded fonts and stylesheets that are already injected.
 */
export function useTypographyFonts(items: VaultItem[]): void {
  useEffect(() => {
    items.forEach((item) => {
      if (item.category === 'typography') loadFont(item.googleFont)
    })
  }, [items])
}
