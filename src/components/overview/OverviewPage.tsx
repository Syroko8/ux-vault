import { useRef, useState } from 'react'
import type { CategoryId } from '../../schemas/vaultSchema'
import { Footer } from '../layout/Footer'
import { CategorySpaces } from './CategorySpaces'
import { HeroSection } from './HeroSection'
import { OwlBackdrop } from './OwlBackdrop'

interface OverviewPageProps {
  counts: Record<CategoryId, number>
  total: number
}

/**
 * Landing overview. A fixed 3D ASCII owl backdrop sits behind a tall hero scroll runway
 * (text fade → fly-through → ambient settle). The radial category menu follows, floating over
 * the dust; approaching it re-forms the particles into the centred category's emblem at its hub.
 */
export function OverviewPage({ counts, total }: OverviewPageProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId | null>(null)
  const runwayRef = useRef<HTMLDivElement>(null)
  const hubRef = useRef<HTMLDivElement>(null)

  return (
    <div className="landing">
      <OwlBackdrop activeCategory={activeCategory} runwayRef={runwayRef} hubRef={hubRef} />
      <HeroSection total={total} runwayRef={runwayRef} />
      <CategorySpaces
        counts={counts}
        onActiveCategoryChange={setActiveCategory}
        hubRef={hubRef}
      />
      <Footer total={total} />
    </div>
  )
}
