import type { VaultItem } from '../../schemas/vaultSchema'
import type { NotifyFn } from '../../utils/clipboard'
import { ComponentCard } from './ComponentCard'
import { PaletteCard } from './PaletteCard'
import { SkillCard } from './SkillCard'
import { TypographyCard } from './TypographyCard'

interface CategoryCardProps {
  item: VaultItem
  specimen: string
  onToggleFavorite: (item: VaultItem) => void
  onInspect: (item: VaultItem) => void
  notify: NotifyFn
}

/** Picks the specialized card for an entry's category. */
export function CategoryCard({
  item,
  specimen,
  onToggleFavorite,
  onInspect,
  notify,
}: CategoryCardProps) {
  switch (item.category) {
    case 'typography':
      return (
        <TypographyCard
          item={item}
          specimen={specimen}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )

    case 'components':
      return (
        <ComponentCard
          item={item}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )

    case 'skills':
      return (
        <SkillCard
          item={item}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )

    case 'palettes':
      return (
        <PaletteCard
          item={item}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )

    default: {
      // Compile-time exhaustiveness: adding a category without a card fails here.
      const unhandled: never = item
      return unhandled
    }
  }
}
