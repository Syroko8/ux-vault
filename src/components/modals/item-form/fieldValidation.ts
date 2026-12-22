/** Validation wiring the item form hands to each category's fields. Keys are schema paths, e.g. `colors.0`. */
export interface FieldValidation {
  fieldErrors: Record<string, string>
  clearError: (key: string) => void
  validateField: (key: string) => void
}
