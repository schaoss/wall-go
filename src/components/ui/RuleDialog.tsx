import { useTranslation } from 'react-i18next'
import GameButton from './GameButton'
import Modal from './Modal'

interface RuleDialogProps {
  open: boolean
  onClose: () => void
  clock?: string
}

export default function RuleDialog({ open, onClose, clock }: RuleDialogProps) {
  const { t } = useTranslation()
  if (!open) return null

  return (
    <Modal title={t('rule.title')} onCancel={onClose}>
      <section className="flex max-h-[92dvh] max-w-2xl w-[90vw] flex-col">
        <h2 className="text-lg font-extrabold text-center px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
          {t('rule.title')}
        </h2>
        <div tabIndex={0} className="overflow-y-auto px-5 pb-4">
          {t('rule.content')
            .split('\n\n')
            .map((section) => {
              const [title, ...lines] = section.split('\n')
              return (
                <section key={title}>
                  <h3 className="pt-4 pb-1 font-bold text-indigo-700 dark:text-indigo-300">
                    {title}
                  </h3>
                  <p className="whitespace-pre-line leading-relaxed">{lines.join('\n')}</p>
                </section>
              )
            })}
        </div>
        <div className="flex items-center justify-center gap-4 px-4 py-2 border-t border-zinc-200 dark:border-zinc-700">
          {clock && (
            <p role="timer" className="text-sm font-medium tabular-nums">
              {t('rule.clock')} · {clock}
            </p>
          )}
          <GameButton className="min-h-11" onClick={onClose}>
            {t('rule.close')}
          </GameButton>
        </div>
      </section>
    </Modal>
  )
}
