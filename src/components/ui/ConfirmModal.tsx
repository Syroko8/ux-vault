import { Modal } from './Modal'

interface ConfirmModalProps {
  title: string
  label: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  toastMessage?: string
}

/** Reusable accessible confirmation dialog for destructive or reset actions. */
export function ConfirmModal({
  title,
  label,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  toastMessage = '',
}: ConfirmModalProps) {
  return (
    <Modal
      title={title}
      label={label}
      onClose={onCancel}
      toastMessage={toastMessage}
    >
      <p>{message}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="control" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className="solid-action" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
