import { languages } from '../../site'
import LanguageThemeSwitcher from './LanguageThemeSwitcher'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AI_LEVELS, type AiLevel, type GameMode, type AiSide } from '../../lib/types'
import { chooseMode, cancelSetup } from '../../lib/analytics'
import { usePanelHistory } from '../usePanelHistory'
import Demo from '../Board/Demo'
import SiteLayout, { Wordmark } from './SiteLayout'

export default function GameModeMenu({
  learn,
  start,
  dark,
  setDark,
}: {
  learn: () => void
  start: (mode: GameMode, level: AiLevel, side: AiSide) => void
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t, i18n } = useTranslation()
  const language = languages.find((l) => l.code === i18n.language)!
  const [showAiSelect, setShowAiSelect] = useState(false)
  const [selectedLevel, setSelectedLevel] = useState<AiLevel>('middle')
  const aiButton = useRef<HTMLButtonElement>(null)
  const secondaryTitle = t('menu.title').split(' · ')[1]
  useEffect(() => {
    const forward = () => {
      if (!showAiSelect && history.state?.wallGoPanel === 'setup') {
        chooseMode('ai')
        setShowAiSelect(true)
      }
    }
    window.addEventListener('popstate', forward)
    return () => window.removeEventListener('popstate', forward)
  }, [showAiSelect])
  const back = usePanelHistory('setup', showAiSelect, () => {
    cancelSetup(selectedLevel)
    setShowAiSelect(false)
    requestAnimationFrame(() => aiButton.current?.focus())
  })

  return (
    <SiteLayout language={language} tools={<LanguageThemeSwitcher dark={dark} setDark={setDark} />}>
      <main className={'start-grid' + (showAiSelect ? ' choosing' : '')}>
        <section className="intro">
          <h1>
            <Wordmark />
            {secondaryTitle && (
              <small>
                <span className="sr-only"> · </span>
                {secondaryTitle}
              </small>
            )}
          </h1>
          <p>{t('menu.intro')}</p>
        </section>
        <Demo />
        {!showAiSelect ? (
          <div className="modes">
            {(['ai', 'pvp'] as const).map((mode) => (
              <button
                key={mode}
                data-start={mode}
                ref={mode === 'ai' ? aiButton : undefined}
                type="button"
                className={'mode ' + mode}
                onClick={() => {
                  chooseMode(mode)
                  if (mode === 'ai') setShowAiSelect(true)
                  else start('pvp', selectedLevel, 'B')
                }}
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {mode === 'ai' ? (
                    <>
                      <rect x="4" y="7" width="16" height="13" rx="4" />
                      <path d="M12 7V3M2 12v3m20-3v3M9 12v2m6-2v2M10 17h4" />
                      <circle cx="12" cy="3" r="1" />
                    </>
                  ) : (
                    <>
                      <circle cx="9" cy="8" r="4" />
                      <path d="M2 20v-1a7 5 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3q4 1 4 5" />
                    </>
                  )}
                </svg>
                <span>
                  <strong>{t('menu.mode.' + mode)}</strong>
                  <small>{t('menu.mode.' + mode + 'Hint')}</small>
                </span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 10h13m-5-5 5 5-5 5" />
                </svg>
              </button>
            ))}
            <button type="button" className="learn" data-start="lesson" onClick={learn}>
              <svg
                width="21"
                height="21"
                aria-hidden="true"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M10 8l6 4-6 4Z" />
              </svg>
              {t('lesson.title')}
            </button>
          </div>
        ) : (
          <div
            className="options"
            onKeyDown={(e) => {
              if (e.key === 'Escape') back()
            }}
          >
            <label>
              {t('menu.ai.level')}
              <select
                autoFocus
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as AiLevel)}
              >
                {AI_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {t('menu.ai.levels.' + l)}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>{t('menu.ai.select')}</legend>
              <div className="sides">
                <button type="button" onClick={() => start('ai', selectedLevel, 'B')}>
                  {t('menu.ai.first')}
                </button>
                <button
                  type="button"
                  onClick={() => start('ai', selectedLevel, Math.random() < 0.5 ? 'B' : 'R')}
                >
                  {t('menu.ai.random')}
                </button>
                <button type="button" onClick={() => start('ai', selectedLevel, 'R')}>
                  {t('menu.ai.second')}
                </button>
              </div>
            </fieldset>
            <button className="back" type="button" onClick={back}>
              ← {t('menu.ai.back')}
            </button>
          </div>
        )}
      </main>
    </SiteLayout>
  )
}
