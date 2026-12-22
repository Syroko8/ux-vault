/** The single dialog that may be open at a time. Item dialogs reference their entry by id. */
export type OverlayState =
  | { kind: 'accent' | 'add' }
  | { kind: 'inspect' | 'edit' | 'delete'; id: string }

/** The entry id an item dialog refers to, or `undefined` when no item dialog is open. */
export function overlayItemId(overlay: OverlayState | null): string | undefined {
  return overlay && 'id' in overlay ? overlay.id : undefined
}
