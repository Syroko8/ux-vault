import type { ComponentItem } from '../../schemas/vaultSchema'
import { copyText, type NotifyFn } from '../../utils/clipboard'
import { Icon } from '../ui/Icon'
import { VaultCard } from '../ui/VaultCard'
import { ComponentLiveDemo } from './ComponentLiveDemo'

interface ComponentCardProps {
  item: ComponentItem
  onToggleFavorite: () => void
  onInspect: () => void
  notify: NotifyFn
}

/** Component card embedding an interactive live UI micro-demo and snippet copy action. */
export function ComponentCard({
  item,
  onToggleFavorite,
  onInspect,
  notify,
}: ComponentCardProps) {
  return (
    <VaultCard
      categoryLabel="Components"
      title={item.title}
      description={item.description}
      tags={item.tags}
      favorite={item.favorite}
      onToggleFavorite={onToggleFavorite}
      onInspect={onInspect}
      quickAction={
        item.snippet ? (
          <button
            type="button"
            className="text-action flex items-center gap-1.5 text-xs"
            onClick={() => void copyText(item.snippet, notify, 'Copied snippet')}
            aria-label={`Copy snippet for ${item.title}`}
          >
            <Icon name="copy" size={14} /> Copy
          </button>
        ) : undefined
      }
    >
      <ComponentLiveDemo type={item.demoType} notify={notify} />
    </VaultCard>
  )
}
