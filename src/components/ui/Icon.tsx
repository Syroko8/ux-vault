import { ICON_PATHS, type IconName } from './iconPaths'

interface IconProps {
  name: IconName
  size?: number
  filled?: boolean
}

/** Lightweight stroke SVG icon aligned with the UX Vault iconography system. */
export function Icon({ name, size = 18, filled = false }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
