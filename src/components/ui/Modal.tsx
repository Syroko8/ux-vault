import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Toast } from './Toast'

interface ModalProps {
  title: string
  label: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
  toastMessage?: string
}

/** Accessible native `<dialog>` overlay with scroll locking, Escape support, and status announcements. */
export function Modal({
  title,
  label,
  children,
  onClose,
  wide = false,
  toastMessage = '',
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.documentElement.style.overflow = previousOverflow
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="overlay-title"
      className={`modal ${wide ? 'modal-wide' : ''}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-inner">
        <header className="flex items-start justify-between gap-4 border-b border-edge p-5 sm:p-6">
          <div className="min-w-0">
            <p className="eyebrow text-accent">{label}</p>
            <h2
              id="overlay-title"
              className="mt-2 font-display text-2xl font-bold wrap-anywhere"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="icon-action"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="space-y-5 p-5 sm:p-6">
          {children}
          <Toast message={toastMessage} inline />
        </div>
      </div>
    </dialog>
  )
}
