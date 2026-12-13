import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import owl from '../../assets/ux-vault-owl.png'
import { Icon } from '../ui/Icon'

function Artwork() {
  const stageRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const motionRef = useRef<MediaQueryList | null>(null)
  const [failed, setFailed] = useState(false)

  function reset() {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = 0
    for (const name of ['--rx', '--ry', '--tx', '--ty']) {
      stageRef.current?.style.removeProperty(name)
    }
  }

  useEffect(() => {
    const media = matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    )
    motionRef.current = media
    media.addEventListener('change', reset)
    return () => {
      media.removeEventListener('change', reset)
      reset()
      motionRef.current = null
    }
  }, [])

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (
      !motionRef.current?.matches ||
      event.pointerType === 'touch' ||
      frameRef.current
    ) {
      return
    }
    const { clientX, clientY, currentTarget } = event
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      const box = currentTarget.getBoundingClientRect()
      const clamp = (value: number) => Math.max(-1, Math.min(1, value))
      const x = clamp((2 * (clientX - box.left)) / box.width - 1)
      const y = clamp((2 * (clientY - box.top)) / box.height - 1)
      currentTarget.style.setProperty('--rx', `${-y * 5}deg`)
      currentTarget.style.setProperty('--ry', `${x * 5}deg`)
      currentTarget.style.setProperty('--tx', `${x * 8}px`)
      currentTarget.style.setProperty('--ty', `${y * 8}px`)
    })
  }

  return (
    <figure className="artwork m-0">
      <div
        ref={stageRef}
        className="art-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={reset}
        onPointerCancel={reset}
      >
        <div className="art-plane">
          {failed ? (
            <svg
              role="img"
              aria-label="Line art of an owl"
              className="art-fallback"
              viewBox="0 0 320 240"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m78 57 42 19q40-15 80 0l42-19-11 58q13 68-71 94-84-26-71-94Z M151 128l9 17 9-17Z M116 159l18 14m70-14-18 14M103 176l27 15m87-15-27 15" />
              <circle cx="126" cy="112" r="23" />
              <circle cx="194" cy="112" r="23" />
              <circle cx="126" cy="112" r="7" fill="currentColor" />
              <circle cx="194" cy="112" r="7" fill="currentColor" />
            </svg>
          ) : (
            <img
              src={owl}
              width={1280}
              height={961}
              fetchPriority="high"
              alt="Glowing owl composed of ASCII characters"
              onError={() => setFailed(true)}
            />
          )}
        </div>
        <span className="art-corner corner-tl" aria-hidden="true" />
        <span className="art-corner corner-tr" aria-hidden="true" />
        <span className="art-corner corner-bl" aria-hidden="true" />
        <span className="art-corner corner-br" aria-hidden="true" />
      </div>
      <figcaption className="art-caption eyebrow flex justify-between gap-3">
        <span>
          FIG. 01 <span className="px-1.5">/</span> ASCII OWL
        </span>
        <span className="flex items-center gap-2">
          <i className="h-1.5 w-1.5 rounded-full bg-current" /> VAULT STUDIES
        </span>
      </figcaption>
    </figure>
  )
}

interface HeroSectionProps {
  total: number
}

/** Studio-dark landing hero with blur-to-sharp ASCII owl framing and staggered entrance copy. */
export function HeroSection({ total }: HeroSectionProps) {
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
    <section className="hero" aria-labelledby="view-title">
      <div className="wrap hero-grid">
        <div className="hero-heading">
          <p className="eyebrow hero-kicker">
            <span /> PERSONAL DESIGN &amp; AI ARCHIVE
          </p>
          <h1 id="view-title" className="hero-title" tabIndex={-1}>
            UX <span>VAULT</span>
          </h1>
        </div>

        <Artwork />

        <div className="hero-note">
          <p>
            UX Vault is a quiet creative workspace for curated typefaces, tactile UI
            components, exportable AI web dev skills, and color palettes.
          </p>
          <a className="explore" href="#categories" onClick={handleExploreClick}>
            <span>Explore categories</span>
            <span className="explore-arrow">
              <Icon name="down" size={17} />
            </span>
          </a>
        </div>
      </div>

      <div className="wrap hero-footer eyebrow">
        <span>
          <span className="hero-footer-mark">+</span> THE PERSONAL LIBRARY
        </span>
        <span>
          {String(total).padStart(2, '0')} ENTRIES <span className="mx-2">/</span> 04
          SPACES
        </span>
      </div>
    </section>
  )
}
