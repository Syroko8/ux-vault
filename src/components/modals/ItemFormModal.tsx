import { useState, type FormEvent } from 'react'
import {
  CATEGORIES,
  DEMO_LABELS,
  INITIAL_PALETTE_COLORS,
  SKILL_STARTER_TEMPLATE,
} from '../../data/seedData'
import {
  VaultItemSchema,
  createNewTagSchema,
  normalizeHex,
  sanitizeSkillFilename,
  type CategoryId,
  type DemoType,
  type VaultItem,
} from '../../schemas/vaultSchema'
import type { NotifyFn } from '../../utils/clipboard'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'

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

    if (category === 'typography') {
      return {
        ...base,
        category,
        googleFont: googleFont.trim() || title.trim(),
        weights,
        pairing,
      }
    }
    if (category === 'components') {
      return {
        ...base,
        category,
        demoType,
        snippet,
      }
    }
    if (category === 'skills') {
      return {
        ...base,
        category,
        filename: filename.trim()
          ? sanitizeSkillFilename(filename, title)
          : sanitizeSkillFilename('', title),
        code,
      }
    }
    return {
      ...base,
      category: 'palettes' as const,
      colors,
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
          {fieldErrors.title && (
            <span role="alert" className="text-sm text-accent">
              {fieldErrors.title}
            </span>
          )}
        </label>

        {category === 'typography' && (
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
                  setGoogleFont(e.target.value)
                  clearError('googleFont')
                }}
                onBlur={() => validateSingleField('googleFont')}
              />
              {fieldErrors.googleFont && (
                <span role="alert" className="text-sm text-accent">
                  {fieldErrors.googleFont}
                </span>
              )}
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
                  setWeights(e.target.value)
                  clearError('weights')
                }}
                onBlur={() => validateSingleField('weights')}
              />
              {fieldErrors.weights && (
                <span role="alert" className="text-sm text-accent">
                  {fieldErrors.weights}
                </span>
              )}
            </label>
            <label className="form-label sm:col-span-2">
              Pairing notes
              <input
                className="field"
                name="pairing"
                value={pairing}
                onChange={(e) => {
                  setPairing(e.target.value)
                  clearError('pairing')
                }}
              />
            </label>
          </div>
        )}

        {category === 'components' && (
          <>
            <label className="form-label">
              Demo
              <select
                className="field"
                name="demoType"
                value={demoType}
                onChange={(e) => setDemoType(e.target.value as DemoType)}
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
                onChange={(e) => setSnippet(e.target.value)}
              />
            </label>
          </>
        )}

        {category === 'skills' && (
          <>
            <label className="form-label">
              Import Markdown (.md)
              <input
                className="field"
                type="file"
                accept=".md,.markdown,text/markdown"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void importMarkdown(file)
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
                  setFilename(e.target.value)
                  clearError('filename')
                }}
                onBlur={() => {
                  if (filename.trim()) {
                    setFilename(sanitizeSkillFilename(filename, title))
                  }
                  validateSingleField('filename')
                }}
                placeholder="my-skill.md"
              />
              {fieldErrors.filename && (
                <span role="alert" className="text-sm text-accent">
                  {fieldErrors.filename}
                </span>
              )}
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
                  setCode(e.target.value)
                  clearError('code')
                }}
                onBlur={() => validateSingleField('code')}
              />
              {fieldErrors.code && (
                <span role="alert" className="text-sm text-accent">
                  {fieldErrors.code}
                </span>
              )}
            </label>
          </>
        )}

        {category === 'palettes' && (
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
                      setColors(next)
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
                      setColors(
                        colors.map((c, index) => (index === i ? e.target.value : c)),
                      )
                      clearError(`colors.${i}`)
                      clearError('colors')
                    }}
                    onBlur={() => validateSingleField(`colors.${i}`)}
                  />
                  {colors.length > 2 && (
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={`Remove color ${i + 1}`}
                      onClick={() => {
                        setColors(colors.filter((_, index) => index !== i))
                        clearError(`colors.${i}`)
                        clearError('colors')
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  )}
                  {colorErr && (
                    <span role="alert" className="w-full text-sm text-accent">
                      {colorErr}
                    </span>
                  )}
                </div>
              )
            })}
            {fieldErrors.colors && (
              <p role="alert" className="text-sm text-accent">
                {fieldErrors.colors}
              </p>
            )}
            {colors.length < 6 && (
              <button
                type="button"
                className="control"
                onClick={() => {
                  setColors([...colors, '#808080'])
                  clearError('colors')
                }}
              >
                <Icon name="plus" size={16} /> Add palette color
              </button>
            )}
          </fieldset>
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
          {fieldErrors.description && (
            <span role="alert" className="text-sm text-accent">
              {fieldErrors.description}
            </span>
          )}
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
          {tagError && (
            <p role="alert" className="text-sm text-accent">
              {tagError}
            </p>
          )}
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
