interface FooterProps {
  total: number
}

/** Overview footer showing the total library count. */
export function Footer({ total }: FooterProps) {
  return (
    <footer className="relative z-[2] border-t border-edge bg-surface">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-5">
        <p className="text-muted">
          <strong className="mr-3 font-display text-ink">UX VAULT</strong> {total}{' '}
          {total === 1 ? 'entry' : 'entries'} in your library
        </p>
      </div>
    </footer>
  )
}
