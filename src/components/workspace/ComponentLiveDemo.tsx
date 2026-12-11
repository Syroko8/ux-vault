import { useEffect, useState } from 'react'
import type { DemoType } from '../../schemas/vaultSchema'
import type { NotifyFn } from '../../utils/clipboard'

interface ComponentLiveDemoProps {
  type: DemoType
  notify: NotifyFn
}

/** Interactive live micro-demos rendered inside component cards and the inspector modal. */
export function ComponentLiveDemo({ type, notify }: ComponentLiveDemoProps) {
  const [on, setOn] = useState(true)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => setLoading(false), 900)
    return () => window.clearTimeout(timer)
  }, [loading])

  if (type === 'switch') {
    return (
      <button
        type="button"
        className="demo-switch-target"
        role="switch"
        aria-label="Demo switch"
        aria-checked={on}
        onClick={() => setOn((prev) => !prev)}
      >
        <span className="demo-switch">
          <i />
        </span>
      </button>
    )
  }

  if (type === 'command') {
    return (
      <button
        type="button"
        className="control"
        onClick={() => notify('Command Palette triggered')}
      >
        <span>Jump to anything…</span>
        <kbd className="font-mono text-muted">⌘K</kbd>
      </button>
    )
  }

  if (type === 'toast') {
    return (
      <button
        type="button"
        className="solid-action"
        onClick={() => notify('Saved to UX Vault archive')}
      >
        Trigger glass toast
      </button>
    )
  }

  if (type === 'skeleton') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-24 flex-1" aria-live="polite">
          {loading ? (
            <div aria-label="Loading demo">
              <div className="shimmer mb-2 h-3 w-3/4 rounded" />
              <div className="shimmer h-3 rounded" />
            </div>
          ) : (
            'Preview ready'
          )}
        </div>
        <button
          type="button"
          className="control"
          disabled={loading}
          onClick={() => setLoading(true)}
        >
          {loading ? 'Loading…' : 'Load'}
        </button>
      </div>
    )
  }

  return <span className="font-mono text-muted">Custom HTML component</span>
}
