interface ToastProps {
  message: string
  inline?: boolean
}

/** Live status region announcing feedback either inside a dialog or as a fixed corner pill. */
export function Toast({ message, inline = false }: ToastProps) {
  const activeClass = inline ? 'status-message' : 'toast'
  return (
    <div role="status" aria-live="polite" className={message ? activeClass : 'sr-only'}>
      {message}
    </div>
  )
}
