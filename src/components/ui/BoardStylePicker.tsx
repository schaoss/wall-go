import { transitionTheme } from '../../lib/transitionTheme'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { boardStyles, useBoardStyle } from '../../lib/boardStyles'
import { showcase } from '../../utils/showcase'
import { Artwork } from '../Board/Artwork'
import Modal from './Modal'

export default function BoardStylePicker({ clock }: { clock?: string }) {
  const { t } = useTranslation()
  const { style, choose } = useBoardStyle()
  const [open, setOpen] = useState(false)
  const title = t('boards.title')
  const close = () => setOpen(false)
  return (
    <>
      <button
        type="button"
        className="tool board-picker"
        data-start="picker"
        aria-haspopup="dialog"
        aria-label={title}
        title={title}
        onClick={() => setOpen(true)}
      >
        <PickerIcon />
      </button>
      {open && (
        <Modal title={title} onCancel={close}>
          <div className="board-options">
            <div className="options-title">
              <h2>{title}</h2>
              {clock && (
                <span role="timer">
                  {t('rule.clock')} · {clock}
                </span>
              )}
              <button type="button" aria-label={t('rule.close')} onClick={close}>
                ×
              </button>
            </div>
            <div className="options-grid">
              {boardStyles.map((id) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={id === style}
                  onClick={() => {
                    if (id === style) return close()
                    transitionTheme(() => choose(id), close)
                  }}
                >
                  <Artwork style={id} board={showcase.board} />
                  <span>
                    {t('boards.' + id)} {id === style && <b aria-hidden="true">✓</b>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

export function PickerIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="3" />
      <path d="M12 3v18M3 12h18" />
      <circle cx="7.5" cy="7.5" r="2" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="16.5" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}
