import { useRef, useState } from 'react'
import { VIEW_TITLE_ID } from '../../constants/dom'
import { CATEGORIES } from '../../data/seedData'
import {
  createNewTagSchema,
  type CategoryId,
  type VaultItem,
} from '../../schemas/vaultSchema'
import type { NotifyFn } from '../../utils/clipboard'
import { Icon } from '../ui/Icon'
import { TagPill } from '../ui/TagPill'
import { ComponentCard } from './ComponentCard'
import { PaletteCard } from './PaletteCard'
import { SkillCard } from './SkillCard'
import { TypographyCard } from './TypographyCard'

interface Filters {
  query: string
  tag: string
  favorite: boolean
}

const EMPTY_FILTERS: Filters = { query: '', tag: '', favorite: false }

interface CategoryWorkspaceProps {
  category: CategoryId
  items: VaultItem[]
  tags: string[]
  specimen: string
  onChangeSpecimen: (text: string) => void
  onOpenAdd: () => void
  onAddTag: (tag: string) => string | null
  onInspect: (item: VaultItem) => void
  onToggleFavorite: (item: VaultItem) => void
  notify: NotifyFn
}

/** Category workspace managing search, starred filter, active tag filter, inline tag creation, and specialized cards. */
export function CategoryWorkspace({
  category,
  items,
  tags,
  specimen,
  onChangeSpecimen,
  onOpenAdd,
  onAddTag,
  onInspect,
  onToggleFavorite,
  notify,
}: CategoryWorkspaceProps) {
  const cat = CATEGORIES.find((c) => c.id === category)!
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [addingTag, setAddingTag] = useState(false)
  const [tagDraft, setTagDraft] = useState('')
  const [tagError, setTagError] = useState('')
  const newTagButtonRef = useRef<HTMLButtonElement>(null)

  const normalizedQuery = filters.query.trim().toLowerCase()
  const results = items.filter((item) => {
    if (filters.favorite && !item.favorite) return false
    if (filters.tag && !item.tags.includes(filters.tag)) return false
    if (!normalizedQuery) return true
    const searchable = [
      item.title,
      item.description,
      ...item.tags,
      item.category === 'skills' ? item.filename : '',
      item.category === 'palettes' ? item.colors.join(' ') : '',
      item.category === 'typography' ? `${item.googleFont} ${item.pairing}` : '',
    ]
      .join(' ')
      .toLowerCase()
    return searchable.includes(normalizedQuery)
  })

  function closeTagForm() {
    setAddingTag(false)
    setTagError('')
    setTagDraft('')
    newTagButtonRef.current?.focus()
  }

  function renderCard(item: VaultItem) {
    if (item.category === 'typography') {
      return (
        <TypographyCard
          key={item.id}
          item={item}
          specimen={specimen}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )
    }
    if (item.category === 'components') {
      return (
        <ComponentCard
          key={item.id}
          item={item}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )
    }
    if (item.category === 'skills') {
      return (
        <SkillCard
          key={item.id}
          item={item}
          onToggleFavorite={() => onToggleFavorite(item)}
          onInspect={() => onInspect(item)}
          notify={notify}
        />
      )
    }
    return (
      <PaletteCard
        key={item.id}
        item={item}
        onToggleFavorite={() => onToggleFavorite(item)}
        onInspect={() => onInspect(item)}
        notify={notify}
      />
    )
  }

  return (
    <section className="wrap section-pad workspace" aria-labelledby={VIEW_TITLE_ID}>
      <p className="eyebrow text-accent">The library / {cat.index}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id={VIEW_TITLE_ID} className="section-title" tabIndex={-1}>
            {cat.label}
          </h1>
          <p className="mt-3 text-muted">{cat.subtitle}</p>
        </div>
        <button
          type="button"
          className="solid-action add-entry-btn"
          aria-label="Add entry"
          onClick={onOpenAdd}
        >
          <span className="add-entry-label">Add entry</span>
          <span className="add-entry-icon" aria-hidden="true">
            <Icon name="plus" size={20} />
          </span>
        </button>
      </div>

      <div className="panel mt-8 space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <div className="search-field flex min-w-0 flex-1 items-center gap-2 px-3">
            <Icon name="search" />
            <input
              className="min-w-0 flex-1"
              aria-label={`Search ${cat.label}`}
              placeholder={`Search ${cat.label.toLowerCase()}…`}
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            />
            {filters.query && (
              <button
                type="button"
                className="icon-action"
                aria-label="Clear search"
                onClick={(e) => {
                  e.currentTarget.parentElement?.querySelector('input')?.focus()
                  setFilters({ ...filters, query: '' })
                }}
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
          <button
            type="button"
            className="control"
            aria-pressed={filters.favorite}
            onClick={() => setFilters({ ...filters, favorite: !filters.favorite })}
          >
            <Icon name="star" filled={filters.favorite} /> Favorites
          </button>
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Filter by tag">
          <button
            type="button"
            className="control"
            aria-pressed={!filters.tag}
            onClick={() => setFilters({ ...filters, tag: '' })}
          >
            All tags
          </button>
          {tags.map((tag) => (
            <TagPill
              key={tag}
              label={tag}
              active={filters.tag === tag}
              onClick={() => setFilters({ ...filters, tag })}
            />
          ))}
          <button
            type="button"
            className="text-action flex items-center gap-1"
            ref={newTagButtonRef}
            aria-expanded={addingTag}
            onClick={() => (addingTag ? closeTagForm() : setAddingTag(true))}
          >
            <Icon name="plus" size={16} /> New tag
          </button>
        </div>

        {addingTag && (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const parsed = createNewTagSchema(tags).safeParse(tagDraft)
              if (!parsed.success) {
                setTagError(parsed.error.issues[0]?.message ?? 'Invalid tag.')
                return
              }
              const message = onAddTag(parsed.data)
              if (message) {
                setTagError(message)
              } else {
                setFilters({ ...filters, tag: parsed.data })
                closeTagForm()
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') closeTagForm()
            }}
          >
            <input
              className="field min-w-0"
              aria-label="New tag name"
              aria-invalid={!!tagError}
              maxLength={24}
              autoFocus
              value={tagDraft}
              onChange={(e) => {
                setTagDraft(e.target.value)
                setTagError('')
              }}
              placeholder="Tag name"
            />
            <button type="submit" className="control">
              Save tag
            </button>
            {tagError && (
              <p role="alert" className="w-full text-sm text-accent">
                {tagError}
              </p>
            )}
          </form>
        )}

        {category === 'typography' && (
          <label className="grid gap-2 border-t border-edge pt-3 sm:grid-cols-[auto_1fr] sm:items-center">
            <span className="font-semibold">Live specimen</span>
            <input
              className="field min-w-0"
              maxLength={120}
              value={specimen}
              onChange={(e) => onChangeSpecimen(e.target.value)}
            />
          </label>
        )}
      </div>

      <p aria-live="polite" className="eyebrow my-5 text-muted">
        {results.length} of {items.length}{' '}
        {items.length === 1 ? 'entry' : 'entries'}
      </p>

      {results.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map(renderCard)}
        </div>
      ) : (
        <div className="panel p-8 text-center">
          <h2 className="font-display text-2xl font-bold">
            {items.length ? 'No matching entries' : 'No entries yet'}
          </h2>
          <button
            type="button"
            className="control mt-4"
            onClick={() => (items.length ? setFilters(EMPTY_FILTERS) : onOpenAdd())}
          >
            {items.length ? 'Reset filters' : 'Add an entry'}
          </button>
        </div>
      )}
    </section>
  )
}
