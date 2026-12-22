import { useState, type FormEvent } from 'react'
import {
  CATEGORIES,
  INITIAL_PALETTE_COLORS,
  SKILL_STARTER_TEMPLATE,
} from '../../data/seedData'
import {
  VaultItemSchema,
  createNewTagSchema,
  sanitizeSkillFilename,
  type CategoryId,
  type DemoType,
  type VaultItem,
} from '../../schemas/vaultSchema'
import type { NotifyFn } from '../../utils/clipboard'
import { FieldError } from '../ui/FieldError'
import { Modal } from '../ui/Modal'
import { ComponentFields } from './item-form/ComponentFields'
import { PaletteFields } from './item-form/PaletteFields'
import { SkillFields } from './item-form/SkillFields'
import { TypographyFields } from './item-form/TypographyFields'

interface ItemFormModalProps {
  item?: VaultItem
  initialCategory: CategoryId
  tagsByCategory: Record<CategoryId, string[]>
  toastMessage: string
  onAddTag: (category: CategoryId, tag: string) => string | null
  onSave: (item: VaultItem) => void
  onClose: () => void
  notify: NotifyFn
}

/** Create/Edit modal validated with Zod on submit and field blur, supporting .md import and inline tags. */
export function ItemFormModal({
  item,
  initialCategory,
  tagsByCategory,
  toastMessage,
  onAddTag,
  onSave,
  onClose,
  notify,
}: ItemFormModalProps) {
  const [category, setCategory] = useState<CategoryId>(item?.category ?? initialCategory)
  const [title, setTitle] = useState(item?.title ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [selectedTags, setSelectedTags] = useState<string[]>(item?.tags ?? [])

  // Typography fields
  const [googleFont, setGoogleFont] = useState(
    item?.category === 'typography' ? item.googleFont : '',
  )
  const [weights, setWeights] = useState(
    item?.category === 'typography' ? item.weights : '400, 600',
  )
  const [pairing, setPairing] = useState(
    item?.category === 'typography' ? item.pairing : '',
  )

  // Component fields
  const [demoType, setDemoType] = useState<DemoType>(
    item?.category === 'components' ? item.demoType : 'switch',
  )
  const [snippet, setSnippet] = useState(
    item?.category === 'components' ? item.snippet : '',
  )

  // Skill fields
  const [filename, setFilename] = useState(
    item?.category === 'skills' ? item.filename : '',
  )
  const [code, setCode] = useState(
    item?.category === 'skills' ? item.code : SKILL_STARTER_TEMPLATE,
  )

  // Palette fields
  const [colors, setColors] = useState<string[]>(
    item?.category === 'palettes' ? item.colors : INITIAL_PALETTE_COLORS,
  )

  // Inline tag & field validation states
  const [newTagDraft, setNewTagDraft] = useState('')
  const [tagError, setTagError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function buildCandidateItem(): unknown {
    const id =
      item?.id ?? `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const base = {
      id,
      title,
      description,
      favorite: item?.favorite ?? false,
      tags: selectedTags,
      createdAt: item?.createdAt ?? Date.now(),
    }

    switch (category) {
      case 'typography':
        return {
          ...base,
          category,
          googleFont: googleFont.trim() || title.trim(),
          weights,
          pairing,
        }
      case 'components':
        return {
          ...base,
          category,
          demoType,
          snippet,
        }
      case 'skills':
        return {
          ...base,
          category,
          // An empty or blank filename falls back to one derived from the title.
          filename: sanitizeSkillFilename(filename, title),
          code,
        }
      case 'palettes':
        return {
          ...base,
          category,
          colors,
        }
      default: {
        const unhandled: never = category
        return unhandled
      }
    }
  }

  function clearError(key: string) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function validateSingleField(key: string) {
    const result = VaultItemSchema.safeParse(buildCandidateItem())
    if (result.success) {
      clearError(key)
      return
    }
    const matchingIssue = result.error.issues.find((issue) => {
      const joined = issue.path.join('.')
      return joined === key || joined.startsWith(`${key}.`)
    })
    setFieldErrors((prev) => {
      const next = { ...prev }
      if (matchingIssue) {
        next[key] = matchingIssue.message
      } else {
        delete next[key]
      }
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = VaultItemSchema.safeParse(buildCandidateItem())
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form'
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      const firstKey = Object.keys(nextErrors)[0]
      if (firstKey) {
        const targetName = firstKey.startsWith('colors.')
          ? `color-${firstKey.split('.')[1]}`
          : firstKey
        const el = event.currentTarget.elements.namedItem(targetName)
        if (el instanceof HTMLElement) el.focus()
      }
      return
    }

    onSave(parsed.data)
  }

  async function importMarkdown(file: File) {
    if (!/\.(md|markdown)$/i.test(file.name)) {
      notify('Choose a Markdown (.md) file.')
      return
    }
    try {
      const text = await file.text()
      setCode(text)
      clearError('code')
      setFilename((current) =>
        current.trim() ? current : file.name.replace(/\.markdown$/i, '.md'),
      )
      clearError('filename')
      setTitle((current) =>
        current.trim()
          ? current
          : text.match(/^name:[ \t]*(.+)$/m)?.[1]?.trim() ||
            file.name.replace(/\.(md|markdown)$/i, '').replace(/[-_]+/g, ' '),
      )
      clearError('title')
      notify(`Imported ${file.name}`)
    } catch {
      notify('Could not read the Markdown file.')
    }
  }

  function handleAddInlineTag() {
    const schema = createNewTagSchema(tagsByCategory[category])
    const parsed = schema.safeParse(newTagDraft)
    if (!parsed.success) {
      setTagError(parsed.error.issues[0]?.message ?? 'Invalid tag.')
      return
    }
    const err = onAddTag(category, parsed.data)
    if (err) {
      setTagError(err)
      return
    }
    setSelectedTags((prev) =>
      prev.includes(parsed.data) ? prev : [...prev, parsed.data],
    )
    setNewTagDraft('')
    setTagError('')
  }

  const validation = { fieldErrors, clearError, validateField: validateSingleField }

  const availableTags = Array.from(
    new Set([...tagsByCategory[category], ...selectedTags]),
  )

  return (
    <Modal
      title={item ? 'Edit entry' : 'Add an entry'}
      label="UX Vault / Library"
      onClose={onClose}
      wide
      toastMessage={toastMessage}
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <fieldset className="min-w-0" disabled={!!item}>
          <legend className="eyebrow mb-3 text-muted">Category</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CATEGORIES.map((c) => (
              <label className="category-option" key={c.id}>
                <input
                  className="sr-only"
                  type="radio"
                  name="category"
                  value={c.id}
                  checked={category === c.id}
                  onChange={() => {
                    setCategory(c.id)
                    setSelectedTags([])
                    setFieldErrors({})
                    setTagError('')
                  }}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="form-label">
          Title
          <input
            className="field"
            name="title"
            aria-required="true"
            aria-invalid={!!fieldErrors.title}
            value={title}
            maxLength={100}
            onChange={(e) => {
              setTitle(e.target.value)
              clearError('title')
            }}
            onBlur={() => validateSingleField('title')}
          />
          <FieldError message={fieldErrors.title} />
        </label>

        {category === 'typography' && (
          <TypographyFields
            googleFont={googleFont}
            weights={weights}
            pairing={pairing}
            onGoogleFontChange={setGoogleFont}
            onWeightsChange={setWeights}
            onPairingChange={setPairing}
            {...validation}
          />
        )}

        {category === 'components' && (
          <ComponentFields
            demoType={demoType}
            snippet={snippet}
            onDemoTypeChange={setDemoType}
            onSnippetChange={setSnippet}
          />
        )}

        {category === 'skills' && (
          <SkillFields
            filename={filename}
            code={code}
            title={title}
            onFilenameChange={setFilename}
            onCodeChange={setCode}
            onImportMarkdown={importMarkdown}
            {...validation}
          />
        )}

        {category === 'palettes' && (
          <PaletteFields
            colors={colors}
            onColorsChange={setColors}
            {...validation}
          />
        )}

        <label className="form-label">
          Description
          <textarea
            className="field"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              clearError('description')
            }}
          />
          <FieldError message={fieldErrors.description} />
        </label>

        <fieldset className="space-y-2">
          <legend className="mb-2 font-semibold">Tags</legend>
          <div className="flex flex-wrap gap-2">
            {availableTags.map((value) => (
              <button
                key={value}
                type="button"
                className="control wrap-anywhere"
                aria-pressed={selectedTags.includes(value)}
                onClick={() =>
                  setSelectedTags((prev) =>
                    prev.includes(value)
                      ? prev.filter((t) => t !== value)
                      : [...prev, value],
                  )
                }
              >
                {value}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              className="field min-w-0 flex-1"
              placeholder="New tag (1–24 chars)"
              aria-label="New form tag"
              aria-invalid={!!tagError}
              maxLength={24}
              value={newTagDraft}
              onChange={(e) => {
                setNewTagDraft(e.target.value)
                setTagError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddInlineTag()
                }
              }}
            />
            <button type="button" className="control" onClick={handleAddInlineTag}>
              Add tag
            </button>
          </div>
          <FieldError message={tagError} as="p" />
        </fieldset>

        <div className="flex flex-wrap justify-end gap-2 border-t border-edge pt-4">
          <button type="button" className="control" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="solid-action">
            Save entry
          </button>
        </div>
      </form>
    </Modal>
  )
}
