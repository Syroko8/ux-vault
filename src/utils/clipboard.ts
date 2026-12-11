export type NotifyFn = (message: string) => void

/** Copies text to the system clipboard and announces the result via toast. */
export async function copyText(
  value: string,
  notify: NotifyFn,
  message = 'Copied to clipboard',
): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
    notify(message)
  } catch {
    notify('Clipboard unavailable. Select the text to copy it manually.')
  }
}

/** Triggers a browser download for a Markdown skill file. */
export function downloadMarkdownFile(
  filename: string,
  content: string,
  notify: NotifyFn,
): void {
  const safeFilename = /\.md$/i.test(filename) ? filename : `${filename}.md`
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/markdown;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = safeFilename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  notify(`Downloaded ${safeFilename}`)
}
