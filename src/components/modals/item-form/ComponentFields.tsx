import { DEMO_LABELS } from '../../../data/seedData'
import type { DemoType } from '../../../schemas/vaultSchema'

interface ComponentFieldsProps {
  demoType: DemoType
  snippet: string
  onDemoTypeChange: (value: DemoType) => void
  onSnippetChange: (value: string) => void
}

export function ComponentFields({
  demoType,
  snippet,
  onDemoTypeChange,
  onSnippetChange,
}: ComponentFieldsProps) {
  return (
    <>
      <label className="form-label">
        Demo
        <select
          className="field"
          name="demoType"
          value={demoType}
          onChange={(e) => onDemoTypeChange(e.target.value as DemoType)}
        >
          {Object.entries(DEMO_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="form-label">
        HTML / Tailwind snippet
        <textarea
          className="field font-mono"
          rows={5}
          name="snippet"
          value={snippet}
          onChange={(e) => onSnippetChange(e.target.value)}
        />
      </label>
    </>
  )
}
