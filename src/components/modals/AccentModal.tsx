import { useRef, useState } from 'react'
import {
  AccentColorSchema,
  normalizeHex,
  type AccentPreference,
  type Theme,
} from '../../schemas/vaultSchema'
import { orange } from '../../utils/appearance'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'

interface AccentModalProps {
  accent: AccentPreference
  theme: Theme
  toastMessage: string
  onUpdate: (next: AccentPreference) => void
  onClose: () => void
}

/** Accent color customization modal validated with Zod HEX color schema. */
export function AccentModal({
  accent,
  theme,
  toastMessage,
  onUpdate,
  onClose,
}: AccentModalProps) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const hexField = useRef<HTMLInputElement>(null)
  const radios = useRef<Record<string, HTMLInputElement | null>>({})

  return (
    <Modal
      title="Accent color"
      label="Appearance"
      onClose={onClose}
      toastMessage={toastMessage}
    >
      <p className="text-muted">
        Choose a highlight for the interface. Your colors are saved in this browser and
        don’t change your library palettes.
      </p>

      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Saved accents</legend>
        {['orange', ...accent.custom].map((id, index, all) => (
          <div className="accent-option" key={id}>
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
              <input
                type="radio"
                name="accent"
                ref={(node) => {
                  radios.current[id] = node
                }}
                checked={accent.selected === id}
                onChange={() => onUpdate({ ...accent, selected: id })}
              />
              <span
                className="color-dot"
                style={{ background: id === 'orange' ? orange(theme) : id }}
              />
              <span>{id === 'orange' ? 'Orange' : id}</span>
              {id === 'orange' && <span className="text-muted">Default</span>}
            </label>
            {id !== 'orange' && (
              <button
                type="button"
                className="icon-action"
                aria-label={`Delete ${id}`}
                onClick={() => {
                  radios.current[all[index + 1] ?? all[index - 1]]?.focus()
                  onUpdate({
                    selected: accent.selected === id ? 'orange' : accent.selected,
                    custom: accent.custom.filter((c) => c !== id),
                  })
                }}
              >
                <Icon name="trash" />
              </button>
            )}
          </div>
        ))}
      </fieldset>

      <form
        className="space-y-2 border-t border-edge pt-4"
        onSubmit={(event) => {
          event.preventDefault()
          const parsed = AccentColorSchema.safeParse(draft)
          if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? 'Enter a valid six-digit hex code.')
            hexField.current?.focus()
            return
          }
          const hex = parsed.data
          const selected =
            hex === orange('light') || hex === orange('dark') ? 'orange' : hex
          onUpdate({
            selected,
            custom:
              selected === 'orange' || accent.custom.includes(hex)
                ? accent.custom
                : [...accent.custom, hex],
          })
          setDraft('')
          setError('')
        }}
      >
        <label className="block font-semibold" htmlFor="accent-hex">
          Custom color
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            type="color"
            className="color-input"
            aria-label="Pick custom color"
            value={normalizeHex(draft) ?? '#7265D7'}
            onChange={(e) => {
              setDraft(e.target.value.toUpperCase())
              setError('')
            }}
          />
          <input
            id="accent-hex"
            ref={hexField}
            className="field min-w-0 flex-1 font-mono"
            value={draft}
            placeholder="#7265D7"
            aria-invalid={!!error}
            aria-describedby={error ? 'accent-error' : undefined}
            onChange={(e) => {
              setDraft(e.target.value)
              setError('')
            }}
          />
          <button type="submit" className="solid-action">
            Add color
          </button>
        </div>
        {error && (
          <p id="accent-error" role="alert" className="text-sm text-accent">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
