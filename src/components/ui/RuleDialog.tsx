import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import { languages } from '@/site'
import MultiplayerRules from './MultiplayerRules'

interface RuleDialogProps {
  count?: number
  open: boolean
  onClose: () => void
  clock?: string
  notice?: string
}

// The four diagrams follow the same setup, movement, clock and scoring
// sections as the illustrated guide in each language.
export function Diagram({ index }: { index: number }) {
  const size = index === 0 ? 7 : 3
  return (
    <svg viewBox="0 0 84 84" aria-hidden="true" className="rule-diagram" fill="none">
      {index === 2 ? (
        <g stroke="currentColor" strokeWidth="3">
          <circle cx="42" cy="46" r="31" />
          <path d="M35 6H49M42 6V15M66 24L72 18" strokeLinecap="round" />
          <text
            x="42"
            y="54"
            fill="currentColor"
            stroke="none"
            fontSize="25"
            fontWeight="700"
            textAnchor="middle"
          >
            90
          </text>
        </g>
      ) : (
        <g transform="translate(4 4)">
          {index === 3 && (
            <>
              <rect width="50.7" height="76" fill="var(--red-ink)" opacity=".16" />
              <rect x="50.7" width="25.3" height="76" fill="var(--blue-ink)" opacity=".16" />
            </>
          )}
          {Array.from({ length: size + 1 }, (_, n) => (n * 76) / size).map((v) => (
            <path key={v} d={`M${v} 0V76 M0 ${v}H76`} stroke="currentColor" opacity=".42" />
          ))}
          {index === 0 && (
            <>
              <circle cx="16.3" cy="16.3" r="4.5" fill="var(--red-ink)" />
              <circle cx="59.7" cy="59.7" r="4.5" fill="var(--red-ink)" />
              <rect x="55.7" y="12.3" width="8" height="8" rx=".7" fill="var(--blue-ink)" />
              <rect x="12.3" y="55.7" width="8" height="8" rx=".7" fill="var(--blue-ink)" />
            </>
          )}
          {index === 1 && (
            <>
              <path
                d="M13 63V38H36"
                stroke="currentColor"
                strokeDasharray="4 3"
                strokeWidth="2.5"
              />
              <path d="M31 32L38 38L31 44" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="13" cy="63" r="8" fill="var(--red-ink)" />
              <path d="M51 27V49" stroke="var(--red-ink)" strokeWidth="5" strokeLinecap="round" />
            </>
          )}
          {index === 3 && (
            <>
              <path d="M51 0V76" stroke="currentColor" strokeWidth="3" />
              <circle cx="13" cy="38" r="8" fill="var(--red-ink)" />
              <rect x="56" y="6" width="14" height="14" rx="1" fill="var(--blue-ink)" />
            </>
          )}
        </g>
      )}
    </svg>
  )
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
          {count > 2 ? (
            <>
              {count === 4 && <p className="house-note">{t('multi.house')}</p>}
              <MultiplayerRules language={language} count={count} />
            </>
          ) : (
            t('rule.content')
              .split('\n\n')
              .map((section, i) => {
                const [title, ...lines] = section.split('\n')
                return (
                  <section key={title}>
                    <Diagram index={i} />
                    <h3>
                      <span aria-hidden="true">0{i + 1}</span>
                      {title}
                    </h3>
                    <p>{lines.join('\n')}</p>
                  </section>
                )
              })
          )}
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
