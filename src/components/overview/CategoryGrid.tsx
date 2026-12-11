import { useState } from 'react'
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
}

/** Sliding rounded-t-3xl curtain presenting the four editorial category cards. */
export function CategoryGrid({ counts }: CategoryGridProps) {
  return (
    <section className="catalog rounded-t-3xl" aria-labelledby="categories">
      <div className="wrap section-pad">
        <div className="mb-8 grid gap-4 md:grid-cols-[1fr_350px] md:items-end">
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

        <div className="grid gap-5 sm:grid-cols-2">
          {CATEGORIES.map((category) => (
            <a
              className="category-card panel"
              href={`#${category.id}`}
              key={category.id}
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
    </section>
  )
}
