import type { MouseEvent, RefObject } from 'react'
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
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return
    }
    event.preventDefault()
    window.history.pushState(null, '', '#categories')
    const target = document.getElementById('categories')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    })
  }

  return (
    <div ref={runwayRef} className="hero-runway">
      <section className="hero" aria-labelledby="view-title">
        <p className="sr-only">
          A glowing 3D owl composed of ASCII characters fills the screen. Scrolling flies
          through it toward the categories.
        </p>

        <div className="hero-fade hero-copy">
          <div className="hero-heading">
            <p className="eyebrow hero-kicker">
              <span /> PERSONAL DESIGN &amp; AI ARCHIVE <span />
            </p>
            <h1 id="view-title" className="hero-title" tabIndex={-1}>
              UX <span>VAULT</span>
            </h1>
          </div>

          <div className="hero-note">
            <p>
              A quiet creative workspace for curated typefaces, tactile UI components,
              exportable AI web dev skills, and color palettes.
            </p>
            <a className="explore" href="#categories" onClick={handleExploreClick}>
              <span>Explore categories</span>
              <span className="explore-arrow">
                <Icon name="down" size={17} />
              </span>
            </a>
          </div>
        </div>

        <div className="hero-fade hero-hud eyebrow" aria-hidden="true">
          <span className="hud-tl">
            <span className="hero-footer-mark">+</span> THE PERSONAL LIBRARY
          </span>
          <span className="hud-tr">
            {String(total).padStart(2, '0')} ENTRIES <span className="mx-2">/</span> 04
            SPACES
          </span>
          <span className="hud-bl">
            FIG. 01 <span className="px-1.5">/</span> ASCII OWL
          </span>
          <span className="hud-br">
            <i className="hud-dot" /> MOVE · CLICK
          </span>
        </div>
      </section>
    </div>
  )
}
