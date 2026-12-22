import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react'

export interface RadialMenuItem {
  id: string
  label: string
}

interface RadialMenuProps {
  items: readonly RadialMenuItem[]
  /** Accessible name of the listbox. */
  label: string
  /** Fires whenever the item resting at the wheel's centre changes (while dragging too). */
  onSelectedChange?: (index: number) => void
  /** Enter / Space, or a click on the already-centred name. */
  onActivate?: (index: number) => void
  /** Content drawn at the wheel's hub (the names orbit around it). */
  hub?: ReactNode
  hubRef?: Ref<HTMLDivElement>
  /** Extra content placed in the free quadrant under the hub (e.g. details + call to action). */
  children?: ReactNode
  className?: string
}

/** Angle between neighbouring names, in degrees. */
const SPACING = 16
/** Wheel delta needed for one detent (a mouse notch is ~100, trackpads arrive in small chunks). */
const WHEEL_NOTCH = 70
/** Rotation speed cap in items per second: steps travel at a constant, analog-feeling pace… */
const SPEED = 4.2
/** …and ease into the detent over the last fraction of a step. */
const LANDING = 11
/** Scroll chaining: only capture the wheel while the menu is (almost) fully on screen. */
const VIEW_SLACK = 24

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Radial "dial" selector: names sit on an arc around a hub and rotate up or down with the
 * mouse wheel, drag/swipe or arrow keys. Rotation advances in detents — a certain scroll
 * distance triggers one step, which then plays at a fixed speed — instead of following the
 * wheel continuously. At either end the wheel releases scrolling back to the page.
 */
export function RadialMenu({
  items,
  label,
  onSelectedChange,
  onActivate,
  hub,
  hubRef,
  children,
  className,
}: RadialMenuProps) {
  const last = items.length - 1
  const rootRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(0)
  const posRef = useRef(0)
  const targetRef = useRef(0)
  const rafRef = useRef(0)
  const suppressClickRef = useRef(false)
  const dragRef = useRef<{
    pointerId: number
    startY: number
    startPos: number
    lastY: number
    lastT: number
    velocity: number
    captured: boolean
  } | null>(null)

  const selected = clamp(Math.round(pos), 0, last)

  useEffect(() => {
    onSelectedChange?.(selected)
  }, [selected, onSelectedChange])

  const apply = useCallback((value: number) => {
    posRef.current = value
    setPos(value)
  }, [])

  const animate = useCallback(() => {
    if (rafRef.current) return
    let prev = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const target = targetRef.current
      const delta = target - posRef.current
      if (Math.abs(delta) < 0.0015) {
        apply(target)
        rafRef.current = 0
        return
      }
      // Constant angular speed far from the detent, exponential landing near it.
      const step = clamp(delta * LANDING, -SPEED, SPEED) * dt
      apply(Math.abs(step) >= Math.abs(delta) ? target : posRef.current + step)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [apply])

  const goTo = useCallback(
    (index: number) => {
      targetRef.current = clamp(index, 0, last)
      if (reducedMotion()) apply(targetRef.current)
      else animate()
    },
    [animate, apply, last],
  )

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  // Native, non-passive wheel listener so detents can stop the page from scrolling.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let acc = 0

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      const rect = el.getBoundingClientRect()
      if (rect.top < -VIEW_SLACK || rect.bottom > window.innerHeight + VIEW_SLACK) return

      const dir = Math.sign(event.deltaY)
      const target = targetRef.current
      const busy = Math.abs(target - posRef.current) > 0.3
      const atEnd = (dir > 0 && target >= last) || (dir < 0 && target <= 0)
      if (atEnd && !busy) {
        acc = 0
        return // chain to the page
      }
      event.preventDefault()
      if (busy) return // one detent at a time: the step plays out before the next one counts

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
      if (Math.sign(acc) !== dir) acc = 0
      acc += event.deltaY * unit
      if (Math.abs(acc) >= WHEEL_NOTCH) {
        acc = 0
        goTo(target + dir)
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [goTo, last])

  /** Pixels of vertical drag per item: the arc length between two names. */
  const itemPixels = () => {
    const radius = (rootRef.current?.clientHeight ?? 600) / 1.7
    return Math.max(36, (radius * SPACING * Math.PI) / 180)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    // A drag that ended outside the names leaves no click behind to consume the flag.
    suppressClickRef.current = false
    const now = performance.now()
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startPos: posRef.current,
      lastY: event.clientY,
      lastT: now,
      velocity: 0,
      captured: false,
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dy = event.clientY - drag.startY
    if (!drag.captured) {
      if (Math.abs(dy) < 6) return
      // Capture only once it is clearly a drag, so plain clicks still reach the names.
      drag.captured = true
      event.currentTarget.setPointerCapture(event.pointerId)
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    const per = itemPixels()
    let next = drag.startPos - dy / per
    // Rubber band past the first and last names.
    if (next < 0) next = -Math.min(0.45, -next * 0.35)
    else if (next > last) next = last + Math.min(0.45, (next - last) * 0.35)
    const now = performance.now()
    const dt = Math.max(1, now - drag.lastT)
    drag.velocity = drag.velocity * 0.6 + ((-(event.clientY - drag.lastY) / per) * 1000 / dt) * 0.4
    drag.lastY = event.clientY
    drag.lastT = now
    apply(next)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (!drag.captured) return
    suppressClickRef.current = true
    // A flick carries on to the next detent; otherwise settle on the nearest one.
    goTo(Math.round(posRef.current + clamp(drag.velocity * 0.12, -1, 1)))
  }

  function handleItemClick(index: number) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (index === selected) onActivate?.(index)
    else goTo(index)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = targetRef.current
    const keys: Record<string, number> = {
      ArrowDown: target + 1,
      ArrowRight: target + 1,
      ArrowUp: target - 1,
      ArrowLeft: target - 1,
      Home: 0,
      End: last,
    }
    if (event.key in keys) {
      event.preventDefault()
      goTo(keys[event.key])
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onActivate?.(selected)
    }
  }

  return (
    <div className={className ? `radial ${className}` : 'radial'}>
      <div ref={hubRef} className="radial-hub" aria-hidden="true">
        {hub}
      </div>

      <div
        ref={rootRef}
        className="radial-wheel"
        role="listbox"
        aria-label={label}
        aria-orientation="vertical"
        aria-activedescendant={`radial-option-${items[selected].id}`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {items.map((item, index) => {
          const offset = index - pos
          const angle = offset * SPACING
          const distance = Math.abs(angle)
          const t = clamp((distance - 4) / 56, 0, 1)
          const fade = 1 - t * t * (3 - 2 * t) * 0.86
          const live = clamp(1 - Math.abs(offset) * 2, 0, 1)
          return (
            <div
              key={item.id}
              id={`radial-option-${item.id}`}
              role="option"
              aria-selected={index === selected}
              className={index === selected ? 'radial-item is-selected' : 'radial-item'}
              style={{
                transform: `rotate(${angle}deg) translate(var(--wheel-r), -50%) scale(${1 - Math.min(1, distance / 48) * 0.14})`,
                opacity: fade,
              }}
              onClick={() => handleItemClick(index)}
            >
              <i className="radial-dot" style={{ opacity: live, transform: `scale(${0.4 + live * 0.6})` }} />
              {item.label}
            </div>
          )
        })}
      </div>

      {children}
    </div>
  )
}
