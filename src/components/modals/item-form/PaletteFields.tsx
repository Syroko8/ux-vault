import { normalizeHex } from '../../../schemas/vaultSchema'
import { FieldError } from '../../ui/FieldError'
import { Icon } from '../../ui/Icon'
import type { FieldValidation } from './fieldValidation'

interface PaletteFieldsProps extends FieldValidation {
  colors: string[]
  onColorsChange: (next: string[]) => void
}

export function PaletteFields({
  colors,
  onColorsChange,
  fieldErrors,
  clearError,
  validateField,
}: PaletteFieldsProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-semibold">Palette colors (2–6)</legend>
      {colors.map((color, i) => {
        const colorErr = fieldErrors[`colors.${i}`]
        return (
          <div className="flex flex-wrap items-center gap-2" key={i}>
            <input
              type="color"
              className="color-input"
              aria-label={`Pick color ${i + 1}`}
              value={normalizeHex(color) ?? '#000000'}
              onChange={(e) => {
                const next = colors.map((c, index) =>
                  index === i ? e.target.value.toUpperCase() : c,
                )
                onColorsChange(next)
                clearError(`colors.${i}`)
                clearError('colors')
              }}
            />
            <input
              className="field min-w-0 flex-1 font-mono"
              name={`color-${i}`}
              aria-label={`Color ${i + 1} hex code`}
              aria-invalid={!!colorErr}
              value={color}
              onChange={(e) => {
                onColorsChange(
                  colors.map((c, index) => (index === i ? e.target.value : c)),
                )
                clearError(`colors.${i}`)
                clearError('colors')
              }}
              onBlur={() => validateField(`colors.${i}`)}
            />
            {colors.length > 2 && (
              <button
                type="button"
                className="icon-action"
                aria-label={`Remove color ${i + 1}`}
                onClick={() => {
                  onColorsChange(colors.filter((_, index) => index !== i))
                  clearError(`colors.${i}`)
                  clearError('colors')
                }}
              >
                <Icon name="trash" />
              </button>
            )}
            <FieldError message={colorErr} fullWidth />
          </div>
        )
      })}
      <FieldError message={fieldErrors.colors} as="p" />
      {colors.length < 6 && (
        <button
          type="button"
          className="control"
          onClick={() => {
            onColorsChange([...colors, '#808080'])
            clearError('colors')
          }}
        >
          <Icon name="plus" size={16} /> Add palette color
        </button>
      )}
    </fieldset>
  )
}
