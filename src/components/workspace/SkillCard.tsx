import type { SkillItem } from '../../schemas/vaultSchema'
import { downloadMarkdownFile, type NotifyFn } from '../../utils/clipboard'
import { Icon } from '../ui/Icon'
import { VaultCard } from '../ui/VaultCard'

interface SkillCardProps {
  item: SkillItem
  onToggleFavorite: () => void
  onInspect: () => void
  notify: NotifyFn
}

/** Skill card highlighting the `.md` filename badge and a one-click Markdown export action. */
export function SkillCard({
  item,
  onToggleFavorite,
  onInspect,
  notify,
}: SkillCardProps) {
  return (
    <VaultCard
      categoryLabel="Skills"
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
          onClick={() => downloadMarkdownFile(item.filename, item.code, notify)}
          aria-label={`Download ${item.filename}`}
        >
          <Icon name="download" size={14} /> .md
        </button>
      }
    >
      <p className="flex min-w-0 items-center gap-2 font-mono text-accent">
        <Icon name="skills" />
        <span className="wrap-anywhere">{item.filename}</span>
      </p>
    </VaultCard>
  )
}
