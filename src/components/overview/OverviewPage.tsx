import { useRef, useState } from 'react'
import type { CategoryId } from '../../schemas/vaultSchema'
import { Footer } from '../layout/Footer'
import { CategoryGrid } from './CategoryGrid'
import { HeroSection } from './HeroSection'
import { OwlBackdrop } from './OwlBackdrop'

interface OverviewPageProps {
  counts: Record<CategoryId, number>
  total: number
  onReset: () => void
}

/**
 * Landing overview. A fixed 3D ASCII owl backdrop sits behind a tall hero scroll runway
 * (text fade → fly-through → ambient settle). The category grid follows; once the dust has
 * settled, hovering or focusing a card re-forms the particles into its emblem.
 */
export function OverviewPage({ counts, total, onReset }: OverviewPageProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId | null>(null)
  const runwayRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  return (
    <div className="landing">
      <OwlBackdrop
        activeCategory={activeCategory}
        runwayRef={runwayRef}
        stageRef={stageRef}
      />
      <HeroSection total={total} runwayRef={runwayRef} />
      <CategoryGrid
        counts={counts}
        activeCategory={activeCategory}
        onActiveCategoryChange={setActiveCategory}
        stageRef={stageRef}
      />
      <Footer total={total} onReset={onReset} />
    </div>
  )
}
