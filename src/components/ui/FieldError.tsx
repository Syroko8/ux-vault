interface FieldErrorProps {
  /** Nothing renders while this is empty or undefined. */
  message: string | undefined
  as?: 'span' | 'p'
  /** Spans the whole row of a wrapping row of controls. */
  fullWidth?: boolean
}

/** Inline validation message, announced to assistive tech as soon as it appears. */
export function FieldError({ message, as: Tag = 'span', fullWidth = false }: FieldErrorProps) {
  if (!message) return null
  return (
    <Tag role="alert" className={fullWidth ? 'w-full text-sm text-accent' : 'text-sm text-accent'}>
      {message}
    </Tag>
  )
}
