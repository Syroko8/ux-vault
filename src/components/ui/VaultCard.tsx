import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { TagPill } from './TagPill'

interface VaultCardProps {
  categoryLabel: string
  title: string
  description: string
  tags: string[]
  favorite: boolean
  onToggleFavorite: () => void
  onInspect: () => void
  quickAction?: ReactNode
  children: ReactNode
}

/** Reusable category item card with 2px border and diagonal inset border-draw hover animation. */
export function VaultCard({
  categoryLabel,
  title,
  description,
  tags,
  favorite,
  onToggleFavorite,
  onInspect,
  quickAction,
  children,
}: VaultCardProps) {
  return (
    <article className="panel library-card flex min-w-0 flex-col">
      <div className="card-trace" aria-hidden="true">
        <span className="trace-top" />
        <span className="trace-right" />
        <span className="trace-bottom" />
        <span className="trace-left" />
      </div>

      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow pt-3 text-accent">{categoryLabel}</p>
        <button
          type="button"
          className="icon-action"
          aria-label={`Favorite ${title}`}
          aria-pressed={favorite}
          onClick={onToggleFavorite}
        >
          <Icon name="star" filled={favorite} />
        </button>
      </div>

      <h2 className="mt-2 font-display text-2xl font-bold wrap-anywhere">{title}</h2>
      <p className="mt-2 mb-5 text-muted wrap-anywhere">{description}</p>

      <div className="card-preview mt-auto">{children}</div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 flex-wrap gap-1.5">
          {tags.map((tag) => (
            <TagPill key={tag} label={tag} />
          ))}
        </div>
        <div className="flex items-center gap-3">
          {quickAction}
          <button
            type="button"
            className="text-action flex items-center gap-1.5"
            onClick={onInspect}
            aria-label={`Inspect ${title}`}
          >
            Details <Icon name="diagonal" size={15} />
          </button>
        </div>
      </div>
    </article>
  )
}
