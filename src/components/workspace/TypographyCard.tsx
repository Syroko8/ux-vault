import { useEffect } from 'react'
import type { TypographyItem } from '../../schemas/vaultSchema'
import { copyText, type NotifyFn } from '../../utils/clipboard'
import { defaultSpecimen, fontFamily, loadFont } from '../../utils/fonts'
import { Icon } from '../ui/Icon'
import { VaultCard } from '../ui/VaultCard'

interface TypographyCardProps {
  item: TypographyItem
  specimen: string
  onToggleFavorite: () => void
  onInspect: () => void
  notify: NotifyFn
}

/** Typography card that dynamically loads Google Fonts and renders live editable specimen text. */
export function TypographyCard({
  item,
  specimen,
  onToggleFavorite,
  onInspect,
  notify,
}: TypographyCardProps) {
  useEffect(() => {
    loadFont(item.googleFont)
  }, [item.googleFont])

  const cssDeclaration = `font-family: ${fontFamily(item.googleFont)};`

  return (
    <VaultCard
      categoryLabel="Typography"
      title={item.title}
      description={item.description}
      tags={item.tags}
      favorite={item.favorite}
      onToggleFavorite={onToggleFavorite}
      onInspect={onInspect}
      quickAction={
        <button
          type="button"
          className="text-action flex items-center gap-1.5 text-xs"
          onClick={() => void copyText(cssDeclaration, notify, 'Copied CSS font-family')}
          aria-label={`Copy CSS for ${item.title}`}
        >
          <Icon name="copy" size={14} /> Copy CSS
        </button>
      }
    >
      <div className="space-y-3">
        <p
          style={{ fontFamily: fontFamily(item.googleFont) }}
          className="text-2xl leading-snug wrap-anywhere"
        >
          {specimen || defaultSpecimen}
        </p>
        <div className="space-y-1 border-t border-edge pt-2.5 text-xs text-muted">
          <p className="font-mono">Weights: {item.weights}</p>
          {item.pairing && <p>{item.pairing}</p>}
        </div>
      </div>
    </VaultCard>
  )
}
