import { useState, type FocusEvent, type RefObject } from 'react'
import { CATEGORIES } from '../../data/seedData'
import type { CategoryId } from '../../schemas/vaultSchema'
import { Icon } from '../ui/Icon'

function CategoryCover({ category }: { category: (typeof CATEGORIES)[number] }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="category-cover" style={{ background: category.fallback }}>
      {!failed && (
        <img
          src={category.image}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
      <span className="category-cover-index">{category.index}</span>
    </div>
  )
}

interface CategoryGridProps {
  counts: Record<CategoryId, number>
  activeCategory: CategoryId | null
  /** Hover/focus on a card morphs the backdrop particles into that category's emblem. */
  onActiveCategoryChange: (category: CategoryId | null) => void
  /** Sticky, transparent stage where the emblem re-assembles (wide screens only). */
  stageRef: RefObject<HTMLDivElement | null>
}

/** Translucent rounded-t-3xl curtain presenting the four category cards beside an emblem stage. */
export function CategoryGrid({
  counts,
  activeCategory,
  onActiveCategoryChange,
  stageRef,
}: CategoryGridProps) {
  const activeLabel = CATEGORIES.find((c) => c.id === activeCategory)?.label

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      onActiveCategoryChange(null)
    }
  }

  return (
    <section className="catalog rounded-t-3xl" aria-labelledby="categories">
      <div className="wrap section-pad catalog-layout">
        <div className="catalog-head mb-8 grid gap-4 md:grid-cols-[1fr_350px] md:items-end">
          <div>
            <p className="eyebrow text-accent">01–04 / Categories</p>
            <h2 id="categories" tabIndex={-1} className="section-title mt-3">
              Curated Spaces
            </h2>
          </div>
          <p className="text-muted leading-relaxed">
            Four focused categories—kept intentionally separate so typography, UI
            patterns, AI skills, and palettes never blur together.
          </p>
        </div>

        <div className="min-w-0">
          <div
            className="grid gap-5 sm:grid-cols-2"
            onMouseLeave={() => onActiveCategoryChange(null)}
            onBlur={handleBlur}
          >
            {CATEGORIES.map((category) => (
              <a
                className="category-card panel"
                href={`#${category.id}`}
                key={category.id}
                onMouseEnter={() => onActiveCategoryChange(category.id)}
                onFocus={() => onActiveCategoryChange(category.id)}
              >
                <CategoryCover category={category} />
                <div className="flex items-start gap-4 p-5 sm:p-6">
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow text-accent">
                      {counts[category.id]}{' '}
                      {counts[category.id] === 1 ? 'entry' : 'entries'}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-bold">
                      {category.label}
                    </h3>
                    <p className="mt-2 text-muted">{category.subtitle}</p>
                  </div>
                  <span className="category-arrow" aria-hidden="true">
                    <Icon name="diagonal" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>

        <div ref={stageRef} className="catalog-stage eyebrow" aria-hidden="true">
          <span>
            FIG. 02 <span className="px-1.5">/</span> {activeLabel ?? 'Hover a space'}
          </span>
          <i className={activeCategory ? 'stage-dot is-live' : 'stage-dot'} />
        </div>
      </div>
    </section>
  )
}
