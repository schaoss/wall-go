import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import { languages } from '@/site'
import RuleSteps from './RuleSteps'

interface RuleDialogProps {
  count?: number
  open: boolean
  onClose: () => void
  clock?: string
  notice?: string
}

export default function RuleDialog({ open, onClose, clock, notice, count = 2 }: RuleDialogProps) {
  const { t, i18n } = useTranslation()
  if (!open) return null
  const language = languages.find((l) => l.code === i18n.language)!
  const label =
    count === 2 ? t('rule.title') : t('multi.players', { count }) + ' · ' + t('rule.title')
  return (
    <Modal title={label} onCancel={onClose}>
      <section className="rulebook">
        <div className="rule-heading">
          <h2>{label}</h2>
          <button
            type="button"
            className="tool"
            onClick={onClose}
            aria-label={t('rule.close')}
            title={t('rule.close')}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="rule-sections" role="region" tabIndex={0} aria-label={label}>
          <RuleSteps count={count} language={language} />
        </div>
        {notice && (
          <p className="timeout-note" role="status">
            {notice}
          </p>
        )}
        {clock && (
          <p role="timer">
            {t('rule.clock')} · {clock}
          </p>
        )}
      </section>
    </Modal>
  )
}
