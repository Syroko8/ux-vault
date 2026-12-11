import type { CategoryId } from '../../schemas/vaultSchema'
import { Footer } from '../layout/Footer'
import { CategoryGrid } from './CategoryGrid'
import { HeroSection } from './HeroSection'

interface OverviewPageProps {
  counts: Record<CategoryId, number>
  total: number
  onReset: () => void
}

/** Landing overview view combining the dark studio hero, sliding curtain grid, and footer. */
export function OverviewPage({ counts, total, onReset }: OverviewPageProps) {
  return (
    <>
      <HeroSection total={total} />
      <CategoryGrid counts={counts} />
      <Footer total={total} onReset={onReset} />
    </>
  )
}
