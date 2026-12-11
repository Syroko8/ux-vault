interface TagPillProps {
  label: string
  active?: boolean
  onClick?: () => void
}

/** Renders either a static metadata tag badge or a toggleable filter pill button. */
export function TagPill({ label, active, onClick }: TagPillProps) {
  if (onClick) {
    return (
      <button
        type="button"
        className="control wrap-anywhere"
        aria-pressed={active}
        onClick={onClick}
      >
        {label}
      </button>
    )
  }

  return <span className="tag font-mono text-xs">{label}</span>
}
