import type { PaletteItem } from '../../schemas/vaultSchema'
import { copyText, type NotifyFn } from '../../utils/clipboard'
import { VaultCard } from '../ui/VaultCard'

interface PaletteCardProps {
  item: PaletteItem
  onToggleFavorite: () => void
  onInspect: () => void
  notify: NotifyFn
}

/** Palette card displaying interactive color swatches and one-click HEX copying. */
export function PaletteCard({
  item,
  onToggleFavorite,
  onInspect,
  notify,
}: PaletteCardProps) {
  return (
    <VaultCard
      categoryLabel="Palettes"
      title={item.title}
      description={item.description}
      tags={item.tags}
      favorite={item.favorite}
      onToggleFavorite={onToggleFavorite}
      onInspect={onInspect}
    >
      <div className="space-y-3">
        <div className="swatch-strip">
          {item.colors.map((color, index) => (
            <button
              type="button"
              key={`${index}-${color}`}
              style={{ background: color }}
              title={`Copy ${color}`}
              aria-label={`Copy ${color}`}
              onClick={() => void copyText(color, notify, `Copied ${color}`)}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {item.colors.map((color, index) => (
            <button
              type="button"
              key={`${index}-${color}`}
              className="text-action font-mono text-xs"
              onClick={() => void copyText(color, notify, `Copied ${color}`)}
            >
              {color}
            </button>
          ))}
        </div>
      </div>
    </VaultCard>
  )
}
