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
/** The menu only re-forms the particles once the fly-through has fully settled. */
const MORPH_MIN_PROGRESS = 0.92
const EMBLEM_FILL = 1.2

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

interface OwlBackdropProps {
  activeCategory: CategoryId | null
  /** Tall scroll runway wrapping the sticky hero; its rect drives `scrollProgress` (0 → 1). */
  runwayRef: RefObject<HTMLElement | null>
  /** Hub of the radial category menu: the emblem re-assembles centred on it, sized to fit it. */
  hubRef: RefObject<HTMLElement | null>
}

interface MenuAnchor {
  origin: [number, number]
  /** Emblem height as a fraction of the viewport height. */
  size: number
}

const DEFAULT_ANCHOR: MenuAnchor = { origin: [0.5, 0.5], size: 0.4 }

/**
 * Fixed WebGL backdrop for the landing page. Owns the scroll/resize listeners so only this
 * component re-renders while scrolling. It writes `--hero-out` (0 → 1) on the runway element so
 * the hero copy can fade out without re-rendering the hero, and keeps the emblem anchored to the
 * menu hub as the page scrolls.
 */
export function OwlBackdrop({ activeCategory, runwayRef, hubRef }: OwlBackdropProps) {
  const [scrollProgress, setScrollProgress] = useState(0)
  const [scale, setScale] = useState(SCALE_DESKTOP)
  const [anchor, setAnchor] = useState<MenuAnchor>(DEFAULT_ANCHOR)

  useEffect(() => {
    let frame = 0

    const readHub = () => {
      const hub = hubRef.current?.getBoundingClientRect()
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      if (!hub || hub.width === 0) return
      const next: MenuAnchor = {
        origin: [
          clamp((hub.left + hub.width / 2) / vw, -0.5, 1.5),
          clamp((hub.top + hub.height / 2) / vh, -0.5, 1.5),
        ],
        // The emblem art fills ~70% of its canvas, so oversize it slightly to fill the hub.
        size: clamp((Math.min(hub.width, hub.height) * EMBLEM_FILL) / vh, 0.08, 0.9),
      }
      setAnchor((prev) =>
        Math.abs(prev.origin[0] - next.origin[0]) < 0.001 &&
        Math.abs(prev.origin[1] - next.origin[1]) < 0.001 &&
        Math.abs(prev.size - next.size) < 0.001
          ? prev
          : next,
      )
    }

    const readProgress = () => {
      frame = 0
      readHub()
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
      readProgress()
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(readProgress)
    }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    const ro = new ResizeObserver(measure)
    for (const el of [runwayRef.current, hubRef.current]) {
      if (el) ro.observe(el)
    }

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
      ro.disconnect()
    }
  }, [runwayRef, hubRef])

  return (
    <AsciiOwlCanvas
      src={owl}
      scrollProgress={scrollProgress}
      activeCategory={
        scrollProgress >= MORPH_MIN_PROGRESS ? (activeCategory ?? 'none') : 'none'
      }
      heroOrigin={HERO_ORIGIN}
      menuOrigin={anchor.origin}
      menuSize={anchor.size}
      scale={scale}
      columns={98}
      depthStrength={0.75}
      background={BACKDROP}
    />
  )
}
