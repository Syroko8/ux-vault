import { useMemo, type ReactNode } from 'react'

interface MarkdownViewerProps {
  source: string
}

type LineKind =
  | 'frontmatter-fence'
  | 'frontmatter-key'
  | 'frontmatter-plain'
  | 'code-fence'
  | 'code-body'
  | 'heading'
  | 'bullet'
  | 'prose'

interface ParsedLine {
  kind: LineKind
  raw: string
  colonIndex?: number
  bulletIndex?: number
}

function parseMarkdownLines(source: string): ParsedLine[] {
  const lines = source.split(/\r?\n/)
  const parsed: ParsedLine[] = []
  let inFrontmatter = false
  let frontmatterClosed = false
  let inCodeFence = false

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx]
    const trimmed = raw.trim()

    if (idx === 0 && trimmed === '---') {
      inFrontmatter = true
      parsed.push({ kind: 'frontmatter-fence', raw })
      continue
    }

    if (inFrontmatter && !frontmatterClosed) {
      if (trimmed === '---') {
        frontmatterClosed = true
        inFrontmatter = false
        parsed.push({ kind: 'frontmatter-fence', raw })
        continue
      }
      const colonIndex = raw.indexOf(':')
      if (colonIndex > 0) {
        parsed.push({ kind: 'frontmatter-key', raw, colonIndex })
        continue
      }
      parsed.push({ kind: 'frontmatter-plain', raw })
      continue
    }

    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence
      parsed.push({ kind: 'code-fence', raw })
      continue
    }

    if (inCodeFence) {
      parsed.push({ kind: 'code-body', raw })
      continue
    }

    if (/^#{1,6}\s/.test(trimmed)) {
      parsed.push({ kind: 'heading', raw })
      continue
    }

    if (/^[-*+]\s/.test(trimmed)) {
      parsed.push({ kind: 'bullet', raw, bulletIndex: raw.search(/[-*+]/) })
      continue
    }

    parsed.push({ kind: 'prose', raw })
  }

  return parsed
}

function renderInlineCode(text: string): ReactNode {
  const parts = text.split(/(`[^`]+`)/g)
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={index} className="md-code">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

function renderParsedLine(line: ParsedLine): ReactNode {
  const { kind, raw } = line
  switch (kind) {
    case 'frontmatter-fence':
      return <span className="md-frontmatter">{raw}</span>
    case 'frontmatter-key': {
      const colonIndex = line.colonIndex ?? 0
      return (
        <>
          <span className="md-key">{raw.slice(0, colonIndex + 1)}</span>
          <span>{raw.slice(colonIndex + 1)}</span>
        </>
      )
    }
    case 'code-fence':
      return <span className="md-fence">{raw}</span>
    case 'code-body':
      return <span className="md-code">{raw || ' '}</span>
    case 'heading':
      return <span className="md-heading">{raw}</span>
    case 'bullet': {
      const bulletPos = line.bulletIndex ?? 0
      return (
        <>
          <span>{raw.slice(0, bulletPos)}</span>
          <span className="md-bullet">{raw[bulletPos]}</span>
          <span>{renderInlineCode(raw.slice(bulletPos + 1))}</span>
        </>
      )
    }
    case 'frontmatter-plain':
      return raw || ' '
    case 'prose':
      return renderInlineCode(raw) || ' '
  }
}

/** Scrollable Markdown viewer with line numbers and syntax highlighting for frontmatter, headings, code fences, and inline code. */
export function MarkdownViewer({ source }: MarkdownViewerProps) {
  const parsedLines = useMemo(() => parseMarkdownLines(source), [source])

  return (
    <div
      className="md-viewer"
      tabIndex={0}
      role="region"
      aria-label="Markdown source"
    >
      {parsedLines.map((line, idx) => (
        <div className="md-line" key={idx}>
          <span className="md-ln" aria-hidden="true">
            {idx + 1}
          </span>
          <span className="md-text">{renderParsedLine(line)}</span>
        </div>
      ))}
    </div>
  )
}
