import type { MouseEvent, RefObject } from 'react'
import { CATEGORIES_ANCHOR_ID, VIEW_TITLE_ID } from '../../constants/dom'
import { isPlainLeftClick } from '../../utils/events'
import { prefersReducedMotion } from '../../utils/motion'
import { Icon } from '../ui/Icon'

interface HeroSectionProps {
  total: number
  /** Tall scroll runway; `OwlBackdrop` reads its rect and writes `--hero-out` on it. */
  runwayRef: RefObject<HTMLDivElement | null>
}

/**
 * Cinematic landing hero: a tall scroll runway with a sticky full-viewport stage. The fixed
 * ASCII owl (`OwlBackdrop`) fills the screen behind it; the copy sits in the lower third and
 * the HUD in the corners. Both fade out over the first part of the runway.
 */
export function HeroSection({ total, runwayRef }: HeroSectionProps) {
  function handleExploreClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    window.history.pushState(null, '', `#${CATEGORIES_ANCHOR_ID}`)
    const target = document.getElementById(CATEGORIES_ANCHOR_ID)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div ref={runwayRef} className="hero-runway">
      <section className="hero" aria-labelledby={VIEW_TITLE_ID}>
        <p className="sr-only">
          A glowing 3D owl composed of ASCII characters fills the screen. Scrolling flies
          through it toward the categories.
        </p>

        <div className="hero-fade hero-copy">
          <div className="hero-heading">
            <h1 id={VIEW_TITLE_ID} className="hero-title" tabIndex={-1}>
              UX <span>VAULT</span>
            </h1>
          </div>

          <div className="hero-note">
            <a
              className="explore"
              href={`#${CATEGORIES_ANCHOR_ID}`}
              onClick={handleExploreClick}
            >
              <span>Explore categories</span>
              <span className="explore-arrow">
                <Icon name="down" size={17} />
              </span>
            </a>
          </div>
        </div>

        <div className="hero-fade hero-hud eyebrow" aria-hidden="true">
          <span className="hud-tl">
            <span className="hero-footer-mark">+</span> PERSONAL DESIGN &amp; AI ARCHIVE
          </span>
          <span className="hud-tr">
            {String(total).padStart(2, '0')} ENTRIES <span className="mx-2">/</span> 04
            SPACES
          </span>
          <span className="hud-br">
            <i className="hud-dot" /> MOVE · CLICK
          </span>
        </div>
      </section>
    </div>
  )
}
