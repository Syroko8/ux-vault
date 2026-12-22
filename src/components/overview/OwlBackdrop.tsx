import { useEffect, useState, type RefObject } from 'react'
import owl from '../../assets/ux-vault-owl.png'
import type { CategoryId } from '../../schemas/vaultSchema'
import { AsciiOwlCanvas } from './AsciiOwlCanvas'

/** Matches the landing's dark `--canvas` token so the fixed canvas blends with the page. */
const BACKDROP = '#09090b'
const HERO_ORIGIN: [number, number] = [0.5, 0.5]
const SCALE_DESKTOP = 1.3
const SCALE_MOBILE = 0.95
/** Hero copy and HUD fade out over the first part of the runway; the owl holds still until 0.32. */
const TEXT_FADE_END = 0.22
/** Category hover only re-forms the particles once the fly-through has fully settled. */
const MORPH_MIN_PROGRESS = 0.92

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

interface OwlBackdropProps {
  activeCategory: CategoryId | null
  /** Tall scroll runway wrapping the sticky hero; its rect drives `scrollProgress` (0 → 1). */
  runwayRef: RefObject<HTMLElement | null>
  /** Sticky stage in the catalog where category emblems re-assemble (hidden on narrow screens). */
  stageRef: RefObject<HTMLElement | null>
}

/**
 * Fixed WebGL backdrop for the landing page. Owns the scroll/resize listeners so only this
 * component re-renders while scrolling. It also writes `--hero-out` (0 → 1) on the runway
 * element so the hero copy can fade out without re-rendering the hero.
 */
export function OwlBackdrop({ activeCategory, runwayRef, stageRef }: OwlBackdropProps) {
  const [scrollProgress, setScrollProgress] = useState(0)
  const [scale, setScale] = useState(SCALE_DESKTOP)
  const [menuOrigin, setMenuOrigin] = useState<[number, number]>([0.5, 0.5])

  useEffect(() => {
    let frame = 0

    const readProgress = () => {
      frame = 0
      const runway = runwayRef.current
      if (!runway) return
      const rect = runway.getBoundingClientRect()
      const travel = Math.max(1, rect.height - window.innerHeight)
      const progress = clamp(-rect.top / travel, 0, 1)
      const textOut = smoothstep(0, TEXT_FADE_END, progress)
      runway.style.setProperty('--hero-out', textOut.toFixed(3))
      runway.toggleAttribute('data-hero-hidden', textOut > 0.98)
      setScrollProgress(progress)
    }

    const measure = () => {
      setScale(window.innerWidth / Math.max(1, window.innerHeight) < 1 ? SCALE_MOBILE : SCALE_DESKTOP)
      const stage = stageRef.current?.getBoundingClientRect()
      // The stage is sticky and vertically centred, so only its x position matters.
      setMenuOrigin(
        stage && stage.width > 0
          ? [clamp((stage.left + stage.width / 2) / Math.max(1, window.innerWidth), 0, 1), 0.5]
          : [0.5, 0.5],
      )
      readProgress()
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(readProgress)
    }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    const ro = new ResizeObserver(measure)
    for (const el of [runwayRef.current, stageRef.current]) {
      if (el) ro.observe(el)
    }

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
      ro.disconnect()
    }
  }, [runwayRef, stageRef])

  return (
    <AsciiOwlCanvas
      src={owl}
      scrollProgress={scrollProgress}
      activeCategory={
        scrollProgress >= MORPH_MIN_PROGRESS ? (activeCategory ?? 'none') : 'none'
      }
      heroOrigin={HERO_ORIGIN}
      menuOrigin={menuOrigin}
      scale={scale}
      columns={98}
      depthStrength={0.75}
      background={BACKDROP}
    />
  )
}
