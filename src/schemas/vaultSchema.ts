import { z } from 'zod'

export const CategoryIdSchema = z.enum([
  'typography',
  'components',
  'skills',
  'palettes',
])
export type CategoryId = z.infer<typeof CategoryIdSchema>

export const DemoTypeSchema = z.enum([
  'switch',
  'command',
  'toast',
  'skeleton',
  'custom',
])
export type DemoType = z.infer<typeof DemoTypeSchema>

export type Theme = 'light' | 'dark'

/** Normalizes a 6-digit hex color string to uppercase `#RRGGBB`, or returns `null`. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!/^#?[0-9a-f]{6}$/i.test(trimmed)) return null
  return `#${trimmed.replace(/^#/, '').toUpperCase()}`
}

/** Ensures a skill filename is safe and always ends with `.md`. */
export function sanitizeSkillFilename(raw: string, fallbackTitle = 'skill'): string {
  const withoutControls = Array.from(raw.trim(), (ch) =>
    ch.charCodeAt(0) < 32 ? '-' : ch,
  ).join('')
  const cleaned = withoutControls.replace(/[\\/:*?"<>|]/g, '-')
  const base =
    cleaned ||
    fallbackTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') ||
    'skill'
  return /\.md$/i.test(base) ? base.replace(/\.md$/i, '.md') : `${base}.md`
}

export const HexColorSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^#?[0-9a-f]{6}$/i.test(val),
    'Enter a six-digit hex code (e.g. #FF5A36).',
  )
  .transform((val) => `#${val.replace(/^#/, '').toUpperCase()}`)

export const AccentColorSchema = HexColorSchema

export const StoredAccentSchema = z.object({
  selected: z.string(),
  custom: z.array(z.string()),
})
export type AccentPreference = z.infer<typeof StoredAccentSchema>

const BaseItemFields = {
  id: z.string().min(1),
  title: z
    .string()
    .trim()
    .min(1, 'Enter a title.')
    .max(100, 'Title must be 100 characters or fewer.'),
  description: z.string().trim().max(500, 'Description must be 500 characters or fewer.'),
  tags: z.array(z.string().trim().min(1)),
  favorite: z.boolean(),
  createdAt: z.number(),
}

export const TypographyItemSchema = z.object({
  ...BaseItemFields,
  category: z.literal('typography'),
  googleFont: z
    .string()
    .trim()
    .min(1, 'Enter a Google Font family name.')
    .max(80, 'Font name must be 80 characters or fewer.'),
  weights: z
    .string()
    .trim()
    .min(1, 'Specify at least one weight (e.g. 400, 600).')
    .max(80, 'Weights must be 80 characters or fewer.'),
  pairing: z.string().trim().max(240, 'Pairing note must be 240 characters or fewer.'),
})

export const ComponentItemSchema = z.object({
  ...BaseItemFields,
  category: z.literal('components'),
  demoType: DemoTypeSchema,
  snippet: z.string(),
})

export const SkillItemSchema = z.object({
  ...BaseItemFields,
  category: z.literal('skills'),
  filename: z
    .string()
    .trim()
    .min(1, 'Enter a Markdown filename.')
    .max(80, 'Filename must be 80 characters or fewer.')
    .transform((val) => sanitizeSkillFilename(val)),
  code: z.string().trim().min(1, 'Markdown content cannot be empty.'),
})

export const PaletteItemSchema = z.object({
  ...BaseItemFields,
  category: z.literal('palettes'),
  colors: z
    .array(HexColorSchema)
    .min(2, 'Add at least 2 colors.')
    .max(6, 'Maximum 6 colors per palette.'),
})

export const VaultItemSchema = z.discriminatedUnion('category', [
  TypographyItemSchema,
  ComponentItemSchema,
  SkillItemSchema,
  PaletteItemSchema,
])

export type TypographyItem = z.infer<typeof TypographyItemSchema>
export type ComponentItem = z.infer<typeof ComponentItemSchema>
export type SkillItem = z.infer<typeof SkillItemSchema>
export type PaletteItem = z.infer<typeof PaletteItemSchema>
export type VaultItem = z.infer<typeof VaultItemSchema>

export const VaultLibrarySchema = z.object({
  items: z.array(VaultItemSchema),
  tagsByCategory: z.object({
    typography: z.array(z.string()),
    components: z.array(z.string()),
    skills: z.array(z.string()),
    palettes: z.array(z.string()),
  }),
})
export type VaultLibrary = z.infer<typeof VaultLibrarySchema>

/** Builds a Zod schema validating a new category tag (1-24 chars, case-insensitive unique). */
export function createNewTagSchema(existingTags: string[]) {
  return z
    .string()
    .trim()
    .min(1, 'Enter a tag name.')
    .max(24, 'Tag must be 24 characters or fewer.')
    .refine(
      (value) => !existingTags.some((t) => t.toLowerCase() === value.toLowerCase()),
      'This tag already exists.',
    )
}
