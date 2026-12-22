import { FieldError } from '../../ui/FieldError'
import type { FieldValidation } from './fieldValidation'

interface TypographyFieldsProps extends FieldValidation {
  googleFont: string
  weights: string
  pairing: string
  onGoogleFontChange: (value: string) => void
  onWeightsChange: (value: string) => void
  onPairingChange: (value: string) => void
}

export function TypographyFields({
  googleFont,
  weights,
  pairing,
  onGoogleFontChange,
  onWeightsChange,
  onPairingChange,
  fieldErrors,
  clearError,
  validateField,
}: TypographyFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="form-label">
        Google Font
        <input
          className="field"
          name="googleFont"
          placeholder="e.g. Space Grotesk"
          aria-invalid={!!fieldErrors.googleFont}
          value={googleFont}
          onChange={(e) => {
            onGoogleFontChange(e.target.value)
            clearError('googleFont')
          }}
          onBlur={() => validateField('googleFont')}
        />
        <FieldError message={fieldErrors.googleFont} />
      </label>
      <label className="form-label">
        Weights
        <input
          className="field"
          name="weights"
          placeholder="400, 600"
          aria-invalid={!!fieldErrors.weights}
          value={weights}
          onChange={(e) => {
            onWeightsChange(e.target.value)
            clearError('weights')
          }}
          onBlur={() => validateField('weights')}
        />
        <FieldError message={fieldErrors.weights} />
      </label>
      <label className="form-label sm:col-span-2">
        Pairing notes
        <input
          className="field"
          name="pairing"
          value={pairing}
          onChange={(e) => {
            onPairingChange(e.target.value)
            clearError('pairing')
          }}
        />
      </label>
    </div>
  )
}
