interface FooterProps {
  total: number
  onReset: () => void
}

/** Overview footer showing total library count and sample reset trigger. */
export function Footer({ total, onReset }: FooterProps) {
  return (
    <footer className="relative z-[2] border-t border-edge bg-surface">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-5">
        <p className="text-muted">
          <strong className="mr-3 font-display text-ink">UX VAULT</strong> {total}{' '}
          {total === 1 ? 'entry' : 'entries'} in your library
        </p>
        <button className="text-action" type="button" onClick={onReset}>
          Reset sample data
        </button>
      </div>
    </footer>
  )
}
