import type { ReactNode } from 'react'

interface MarkdownViewerProps {
  source: string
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

/** Scrollable Markdown viewer with line numbers and syntax highlighting for frontmatter, headings, code fences, and inline code. */
export function MarkdownViewer({ source }: MarkdownViewerProps) {
  const lines = source.split(/\r?\n/)
  let inFrontmatter = false
  let frontmatterClosed = false
  let inCodeFence = false

  return (
    <div
      className="md-viewer"
      tabIndex={0}
      role="region"
      aria-label="Markdown source"
    >
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        let content: ReactNode = line || ' '

        if (idx === 0 && trimmed === '---') {
          inFrontmatter = true
          content = <span className="md-frontmatter">{line}</span>
        } else if (inFrontmatter && !frontmatterClosed) {
          if (trimmed === '---') {
            frontmatterClosed = true
            inFrontmatter = false
            content = <span className="md-frontmatter">{line}</span>
          } else {
            const colonIndex = line.indexOf(':')
            if (colonIndex > 0) {
              content = (
                <>
                  <span className="md-key">{line.slice(0, colonIndex + 1)}</span>
                  <span>{line.slice(colonIndex + 1)}</span>
                </>
              )
            }
          }
        } else if (trimmed.startsWith('```')) {
          inCodeFence = !inCodeFence
          content = <span className="md-fence">{line}</span>
        } else if (inCodeFence) {
          content = <span className="md-code">{line || ' '}</span>
        } else if (/^#{1,6}\s/.test(trimmed)) {
          content = <span className="md-heading">{line}</span>
        } else if (/^[-*+]\s/.test(trimmed)) {
          const bulletPos = line.search(/[-*+]/)
          content = (
            <>
              <span>{line.slice(0, bulletPos)}</span>
              <span className="md-bullet">{line[bulletPos]}</span>
              <span>{renderInlineCode(line.slice(bulletPos + 1))}</span>
            </>
          )
        } else {
          content = renderInlineCode(line) || ' '
        }

        return (
          <div className="md-line" key={idx}>
            <span className="md-ln" aria-hidden="true">
              {idx + 1}
            </span>
            <span className="md-text">{content}</span>
          </div>
        )
      })}
    </div>
  )
}
