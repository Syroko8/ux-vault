import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { CATEGORIES_ANCHOR_ID } from '../../constants/dom'
import { CATEGORIES } from '../../data/seedData'
import type { CategoryId } from '../../schemas/vaultSchema'
import { Icon } from '../ui/Icon'
import { RadialMenu } from './RadialMenu'

/** The cursor engages the menu within this distance of it (px)… */
const NEAR_ENTER = 56
/** …and keeps it engaged until it moves this far away (hysteresis, so the emblem doesn't flicker). */
const NEAR_EXIT = 150

interface CategorySpacesProps {
  counts: Record<CategoryId, number>
  /** Engaged menu → the centred category's id (particles form its emblem); otherwise null. */
  onActiveCategoryChange: (category: CategoryId | null) => void
  /** Hub of the wheel: the backdrop re-assembles the emblem over this element. */
  hubRef: RefObject<HTMLDivElement | null>
}

function distanceToRect(x: number, y: number, rect: DOMRect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right)
  const dy = Math.max(rect.top - y, 0, y - rect.bottom)
  return Math.hypot(dx, dy)
}

function openSpace(id: CategoryId) {
  window.location.hash = id
}

/**
 * Transparent section floating over the glyph dust: a radial menu of the four spaces whose hub
 * is where the particles assemble the centred category's emblem. The formation is triggered by
 * the cursor approaching the menu, keyboard focus inside it, or hovering the "Open" button.
 * Touch screens have no hover, so there the menu engages while it is on screen.
 */
export function CategorySpaces({ counts, onActiveCategoryChange, hubRef }: CategorySpacesProps) {
  const [selected, setSelected] = useState(0)
  const [near, setNear] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touchInView, setTouchInView] = useState(false)
  const zoneRef = useRef<HTMLDivElement>(null)

  const category = CATEGORIES[selected]
  const engaged = near || focused || touchInView

  useEffect(() => {
    onActiveCategoryChange(engaged ? category.id : null)
  }, [engaged, category.id, onActiveCategoryChange])

  useEffect(() => () => onActiveCategoryChange(null), [onActiveCategoryChange])

  // Proximity: measured against the whole menu block (wheel, hub, details and button).
  useEffect(() => {
    let pointer: { x: number; y: number } | null = null
    let isNear = false

    const evaluate = () => {
      const zone = zoneRef.current
      if (!zone || !pointer) return
      const d = distanceToRect(pointer.x, pointer.y, zone.getBoundingClientRect())
      const next = d <= (isNear ? NEAR_EXIT : NEAR_ENTER)
      if (next !== isNear) {
        isNear = next
        setNear(next)
      }
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      evaluate()
    }
    const onLeave = () => {
      pointer = null
      if (isNear) {
        isNear = false
        setNear(false)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', evaluate, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', evaluate)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  // Touch-only devices: no hover to approach with, so engage while the menu is mostly visible.
  useEffect(() => {
    const zone = zoneRef.current
    const noHover = window.matchMedia('(hover: none)')
    if (!zone) return
    const io = new IntersectionObserver(
      ([entry]) => setTouchInView(noHover.matches && entry.intersectionRatio >= 0.6),
      { threshold: [0, 0.6, 1] },
    )
    io.observe(zone)
    return () => io.disconnect()
  }, [])

  const handleActivate = useCallback((index: number) => openSpace(CATEGORIES[index].id), [])

  return (
    // `#categories` is the Explore button's target: the whole section lands at the top of the view.
    <section id={CATEGORIES_ANCHOR_ID} tabIndex={-1} className="spaces" aria-labelledby="spaces-title">
      <div className="wrap section-pad spaces-layout">
        <div className="spaces-head">
          <h2 id="spaces-title" className="sr-only">
            Categories
          </h2>
          <p className="spaces-lede">
            A quiet creative workspace for curated typefaces, tactile UI components,
            exportable AI web dev skills, and color palettes.
          </p>
        </div>

        <div
          ref={zoneRef}
          className="spaces-menu"
          // Only keyboard focus engages: a mouse click focuses the wheel too, but then proximity rules.
          onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
          onKeyDown={() => setFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
          }}
        >
          <RadialMenu
            items={CATEGORIES}
            label="Category spaces. Use the arrow keys to rotate, Enter to open."
            onSelectedChange={setSelected}
            onActivate={handleActivate}
            hubRef={hubRef}
            // Faint orbit marking where the emblem forms; it dissolves once the particles arrive.
            hub={<span className={engaged ? 'radial-ring is-live' : 'radial-ring'} />}
          >
            <div className="radial-details" aria-live="polite">
              <p className="eyebrow text-accent">
                {category.index} / 04 <span className="px-1.5 text-muted">·</span>
                {counts[category.id]} {counts[category.id] === 1 ? 'entry' : 'entries'}
              </p>
              <p className="mt-2 text-muted leading-relaxed">{category.subtitle}</p>
              {/* Inside the proximity zone, so hovering it also keeps the emblem formed. */}
              <a className="explore spaces-open" href={`#${category.id}`}>
                <span>Open {category.label}</span>
                <span className="explore-arrow">
                  <Icon name="diagonal" size={16} />
                </span>
              </a>
            </div>
          </RadialMenu>
        </div>
      </div>
    </section>
  )
}
