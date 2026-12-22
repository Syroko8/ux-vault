import type {
  AccentPreference,
  CategoryId,
  Theme,
  VaultItem,
} from '../../schemas/vaultSchema'
import type { OverlayState } from '../../types/overlay'
import type { NotifyFn } from '../../utils/clipboard'
import { ConfirmModal } from '../ui/ConfirmModal'
import { AccentModal } from './AccentModal'
import { InspectorModal } from './InspectorModal'
import { ItemFormModal } from './ItemFormModal'

interface AppOverlaysProps {
  overlay: OverlayState | null
  /** The entry an item dialog refers to; `undefined` if none is open or it no longer exists. */
  activeItem: VaultItem | undefined
  /** Shown inside the open dialog (the page-level toast is hidden while one is open). */
  toast: string
  notify: NotifyFn
  /** Closes the dialog and restores focus to its opener. */
  onClose: () => void
  /** Swaps dialogs while keeping the original opener for focus restoration. */
  onSwitch: (next: OverlayState) => void

  // Accent dialog
  accent: AccentPreference
  /** The saved theme preference (not the landing's forced dark theme). */
  theme: Theme
  onUpdateAccent: (next: AccentPreference) => void

  // Add / edit form
  initialCategory: CategoryId
  tagsByCategory: Record<CategoryId, string[]>
  onAddTag: (category: CategoryId, tag: string) => string | null
  onSaveItem: (item: VaultItem, mode: 'create' | 'update') => void

  // Inspector and delete confirmation
  specimen: string
  onToggleFavorite: (item: VaultItem) => void
  onDeleteItem: (itemId: string) => void
}

/** Renders the single open dialog, if any. */
export function AppOverlays({
  overlay,
  activeItem,
  toast,
  notify,
  onClose,
  onSwitch,
  accent,
  theme,
  onUpdateAccent,
  initialCategory,
  tagsByCategory,
  onAddTag,
  onSaveItem,
  specimen,
  onToggleFavorite,
  onDeleteItem,
}: AppOverlaysProps) {
  if (!overlay) return null

  switch (overlay.kind) {
    case 'accent':
      return (
        <AccentModal
          accent={accent}
          theme={theme}
          toastMessage={toast}
          onUpdate={onUpdateAccent}
          onClose={onClose}
        />
      )

    case 'add':
    case 'edit':
      // An `edit` whose entry has disappeared renders as an Add form, as it always has.
      return (
        <ItemFormModal
          item={activeItem}
          initialCategory={initialCategory}
          tagsByCategory={tagsByCategory}
          toastMessage={toast}
          onAddTag={onAddTag}
          notify={notify}
          onClose={onClose}
          onSave={(savedItem) => {
            onSaveItem(savedItem, activeItem ? 'update' : 'create')
            onClose()
          }}
        />
      )

    case 'inspect':
      if (!activeItem) return null
      return (
        <InspectorModal
          item={activeItem}
          specimen={specimen}
          toastMessage={toast}
          onClose={onClose}
          onToggleFavorite={() => onToggleFavorite(activeItem)}
          onEdit={() => onSwitch({ kind: 'edit', id: activeItem.id })}
          onDelete={() => onSwitch({ kind: 'delete', id: activeItem.id })}
          notify={notify}
        />
      )

    case 'delete':
      if (!activeItem) return null
      return (
        <ConfirmModal
          title="Delete entry?"
          label="UX Vault / Library"
          message={`“${activeItem.title}” will be removed from your library.`}
          confirmLabel="Delete entry"
          toastMessage={toast}
          onCancel={() => onSwitch({ kind: 'inspect', id: activeItem.id })}
          onConfirm={() => {
            onDeleteItem(activeItem.id)
            onClose()
          }}
        />
      )

    default: {
      // Compile-time exhaustiveness: adding an overlay kind without a case fails here.
      const unhandled: never = overlay
      return unhandled
    }
  }
}
