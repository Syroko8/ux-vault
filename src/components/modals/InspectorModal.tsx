import { useState } from 'react'
import type { VaultItem } from '../../schemas/vaultSchema'
import { rgb } from '../../utils/appearance'
import { copyText, downloadMarkdownFile, type NotifyFn } from '../../utils/clipboard'
import { defaultSpecimen, fontFamily } from '../../utils/fonts'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { TagPill } from '../ui/TagPill'
import { ComponentLiveDemo } from '../workspace/ComponentLiveDemo'
import { MarkdownViewer } from './MarkdownViewer'

interface InspectorModalProps {
  item: VaultItem
  specimen: string
  toastMessage: string
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onToggleFavorite: () => void
  notify: NotifyFn
}

/** Detail inspection modal supporting specimen sizing, component code, .md export, and HEX/RGB palette copying. */
export function InspectorModal({
  item,
  specimen,
  toastMessage,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  notify,
}: InspectorModalProps) {
  const [size, setSize] = useState(42)

  return (
    <Modal
      title={item.title}
      label="UX Vault / Library"
      onClose={onClose}
      wide
      toastMessage={toastMessage}
    >
      <p className="text-muted wrap-anywhere">{item.description}</p>

      <div className="flex flex-wrap gap-2">
        {item.tags.map((tag) => (
          <TagPill key={tag} label={tag} />
        ))}
      </div>

      {item.category === 'typography' && (
        <div className="card-preview space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex flex-wrap items-center gap-3 font-semibold">
              <span>Specimen size: {size}px</span>
              <input
                aria-label="Specimen size"
                type="range"
                min={16}
                max={72}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              className="control"
              onClick={() =>
                void copyText(
                  `font-family: ${fontFamily(item.googleFont)};`,
                  notify,
                  'Copied CSS font-family',
                )
              }
            >
              <Icon name="copy" size={16} /> Copy CSS
            </button>
          </div>
          <p
            className="wrap-anywhere"
            style={{ fontFamily: fontFamily(item.googleFont), fontSize: size }}
          >
            {specimen || defaultSpecimen}
          </p>
          <p className="font-mono text-xs text-muted">Weights: {item.weights}</p>
          {item.pairing && <p>{item.pairing}</p>}
        </div>
      )}

      {item.category === 'components' && (
        <>
          <div className="card-preview">
            <ComponentLiveDemo type={item.demoType} notify={notify} />
          </div>
          <pre className="code-block" tabIndex={0} aria-label="Component snippet">
            {item.snippet || 'No snippet saved.'}
          </pre>
          {item.snippet && (
            <button
              type="button"
              className="control"
              onClick={() => void copyText(item.snippet, notify, 'Copied snippet')}
            >
              <Icon name="copy" size={16} /> Copy snippet
            </button>
          )}
        </>
      )}

      {item.category === 'skills' && (
        <>
          <p className="flex items-center gap-2 font-mono text-accent wrap-anywhere">
            <Icon name="skills" />
            <span>{item.filename}</span>
          </p>
          <MarkdownViewer source={item.code} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="control"
              onClick={() => void copyText(item.code, notify, 'Copied Markdown')}
            >
              <Icon name="copy" size={16} /> Copy Markdown
            </button>
            <button
              type="button"
              className="solid-action"
              onClick={() => downloadMarkdownFile(item.filename, item.code, notify)}
            >
              <Icon name="download" size={16} /> Export .md
            </button>
          </div>
        </>
      )}

      {item.category === 'palettes' && (
        <div className="space-y-4">
          <div className="swatch-strip">
            {item.colors.map((color, index) => (
              <button
                type="button"
                key={`${index}-${color}`}
                style={{ background: color, minHeight: '72px' }}
                title={`Copy ${color}`}
                aria-label={`Copy ${color}`}
                onClick={() => void copyText(color, notify, `Copied ${color}`)}
              />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {item.colors.map((color, index) => {
              const rgbValue = `rgb(${rgb(color).join(', ')})`
              return (
                <div
                  key={`${index}-${color}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-edge bg-raised px-3 py-2"
                >
                  <span className="flex items-center gap-2 font-mono font-semibold">
                    <span className="color-dot" style={{ background: color }} />
                    {color}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-action font-mono text-xs"
                      onClick={() => void copyText(color, notify, `Copied ${color}`)}
                    >
                      HEX
                    </button>
                    <button
                      type="button"
                      className="text-action font-mono text-xs"
                      onClick={() => void copyText(rgbValue, notify, `Copied ${rgbValue}`)}
                    >
                      {rgbValue}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-edge pt-4">
        <button type="button" className="solid-action" onClick={onEdit}>
          Edit entry
        </button>
        <button
          type="button"
          className="control"
          aria-pressed={item.favorite}
          onClick={onToggleFavorite}
        >
          <Icon name="star" filled={item.favorite} /> Favorite
        </button>
        <button type="button" className="control" onClick={onDelete}>
          <Icon name="trash" /> Delete
        </button>
      </div>
    </Modal>
  )
}
