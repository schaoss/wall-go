// src/components/ui/Navbar.tsx
import GameButton from './GameButton'
import type { Phase } from '@/lib/types'
import LanguageThemeSwitcher from './LanguageThemeSwitcher'
import { useTranslation } from 'react-i18next'

export default function Navbar({
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onHome,
  phase,
  clock,
  dark,
  setDark,
}: {
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  onHome: () => void
  phase: Phase
  clock?: string
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="w-full flex justify-between transition-all duration-500">
      <div className="flex gap-2 items-center">
        <GameButton
          onClick={onUndo}
          disabled={!canUndo || phase === 'finished'}
          ariaLabel={t('nav.undoAria', 'Undo')}
        >
          ↶ <span className="max-[480px]:sr-only">{t('nav.undo')}</span>
        </GameButton>
        <GameButton
          onClick={onRedo}
          disabled={!canRedo || phase === 'finished'}
          ariaLabel={t('nav.redoAria', 'Redo')}
        >
          ↷ <span className="max-[480px]:sr-only">{t('nav.redo')}</span>
        </GameButton>
      </div>
      <div className="flex gap-2 items-center">
        <GameButton onClick={onHome} ariaLabel={t('nav.menu', 'Menu')}>
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            stroke="currentColor"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 10 12 3l9 7v10h-6v-7H9v7H3Z" />
          </svg>
        </GameButton>
        <LanguageThemeSwitcher clock={clock} dark={dark} setDark={setDark} />
      </div>
    </div>
  )
}
