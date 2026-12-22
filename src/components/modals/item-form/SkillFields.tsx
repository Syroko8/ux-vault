import { sanitizeSkillFilename } from '../../../schemas/vaultSchema'
import { FieldError } from '../../ui/FieldError'
import type { FieldValidation } from './fieldValidation'

interface SkillFieldsProps extends FieldValidation {
  filename: string
  code: string
  /** The entry title, used as the filename fallback when sanitizing. */
  title: string
  onFilenameChange: (value: string) => void
  onCodeChange: (value: string) => void
  onImportMarkdown: (file: File) => Promise<void>
}

export function SkillFields({
  filename,
  code,
  title,
  onFilenameChange,
  onCodeChange,
  onImportMarkdown,
  fieldErrors,
  clearError,
  validateField,
}: SkillFieldsProps) {
  return (
    <>
      <label className="form-label">
        Import Markdown (.md)
        <input
          className="field"
          type="file"
          accept=".md,.markdown,text/markdown"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void onImportMarkdown(file)
            e.target.value = ''
          }}
        />
      </label>
      <label className="form-label">
        Filename
        <input
          className="field font-mono"
          name="filename"
          aria-invalid={!!fieldErrors.filename}
          value={filename}
          onChange={(e) => {
            onFilenameChange(e.target.value)
            clearError('filename')
          }}
          onBlur={() => {
            if (filename.trim()) {
              onFilenameChange(sanitizeSkillFilename(filename, title))
            }
            validateField('filename')
          }}
          placeholder="my-skill.md"
        />
        <FieldError message={fieldErrors.filename} />
      </label>
      <label className="form-label">
        Markdown source
        <textarea
          className="field font-mono"
          name="code"
          rows={7}
          aria-invalid={!!fieldErrors.code}
          value={code}
          onChange={(e) => {
            onCodeChange(e.target.value)
            clearError('code')
          }}
          onBlur={() => validateField('code')}
        />
        <FieldError message={fieldErrors.code} />
      </label>
    </>
  )
}
