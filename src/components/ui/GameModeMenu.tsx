import { languages } from '../../site'
import LanguageThemeSwitcher from './LanguageThemeSwitcher'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AI_LEVELS,
  ALL_PLAYERS,
  type AiLevel,
  type GameMode,
  type AiSide,
  type PlayerCount,
} from '@/lib/types'
import { chooseMode, cancelSetup } from '../../lib/analytics'
import { readSlot, SAVE_KEY, type MatchConfig, type MatchStart } from '../../store/savedGame'
import ConfirmDialog from './ConfirmDialog'
import { usePanelHistory } from '../usePanelHistory'
import { colorName } from '@/lib/playerNames'
import { boardColors, useBoardStyle } from '@/lib/boardStyles'
import '@/assets/multi.css'
import MatchReview from '../MatchReview'
import Demo from '../Board/Demo'
import SiteLayout, { Wordmark } from './SiteLayout'

export default function GameModeMenu({
  learn,
  start,
  dark,
  setDark,
}: {
  learn: () => void
  start: (match: MatchStart) => void
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t, i18n } = useTranslation()
  const language = languages.find((l) => l.code === i18n.language)!
  const style = useBoardStyle((s) => s.style)
  const [showHistory, setShowHistory] = useState(false)
  const [showAiSelect, setShowAiSelect] = useState(false)
  const [selectedLevel, setSelectedLevel] = useState<AiLevel>('middle')
  const aiButton = useRef<HTMLButtonElement>(null)
  const secondaryTitle = t('menu.title').split(' · ')[1]
  const [slot, setSlot] = useState(readSlot)
  const [pending, setPending] = useState<MatchConfig>()
  const { saved } = slot
  useEffect(() => {
    const refresh = () => {
      setSlot(readSlot())
      setPending(undefined)
    }
    const storage = (e: StorageEvent) => {
      if (e.key === SAVE_KEY || e.key === null) refresh()
    }
    window.addEventListener('storage', storage)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', storage)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  function begin(mode: GameMode, level: AiLevel, side: AiSide, count: PlayerCount = 2) {
    const current = readSlot()
    const config = { mode, level, side, ...(count > 2 && { count }) }
    if (current.saved) {
      setSlot(current)
      setPending(config)
    } else start({ config, raw: current.raw })
  }
  function replace() {
    const current = readSlot()
    if (pending && saved && current.raw === slot.raw) {
      start({ config: pending, raw: slot.raw, replaced: saved })
    } else {
      setSlot(current)
      setPending(undefined)
    }
  }
  function resume() {
    const current = readSlot()
    if (current.saved && current.raw === slot.raw)
      start({ config: current.saved.config, raw: current.raw, saved: current.saved })
    else setSlot(current)
  }
  useEffect(() => {
    const forward = () => {
      if (history.state?.wallGoPanel === 'history') setShowHistory(true)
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
  const closeHistory = usePanelHistory('history', showHistory, () => setShowHistory(false))

  return (
    <SiteLayout
      language={language}
      tools={<LanguageThemeSwitcher suggestLanguage dark={dark} setDark={setDark} />}
    >
      <main className={'start-grid' + (showAiSelect ? ' choosing' : saved ? ' resuming' : '')}>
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
            {saved && (
              <button className="mode resume" type="button" onClick={resume}>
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
                  <path d="M3 11a9 9 0 1 1 2.4 7M3 5v6h6M12 7v5l3 2" />
                </svg>
                <span>
                  <strong>{t('save.resume')}</strong>
                  <small>
                    {saved.config.mode === 'ai'
                      ? 'AI · ' + t('menu.ai.levels.' + saved.config.level)
                      : saved.config.count
                        ? t('multi.players', { count: saved.config.count })
                        : t('menu.mode.pvp')}
                    {' · '}
                    {t('game.turn', {
                      color: colorName(t, saved.position.turn),
                    })}
                  </small>
                </span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="currentColor"
                >
                  <path d="M6 4l13 8-13 8Z" />
                </svg>
              </button>
            )}
            <button
              data-start="ai"
              ref={aiButton}
              type="button"
              className="mode ai"
              onClick={() => {
                chooseMode('ai')
                setShowAiSelect(true)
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
                <rect x="4" y="7" width="16" height="13" rx="4" />
                <path d="M12 7V3M2 12v3m20-3v3M9 12v2m6-2v2M10 17h4" />
                <circle cx="12" cy="3" r="1" />
              </svg>
              <span>
                <strong>{t('menu.mode.ai')}</strong>
                <small>{t('menu.mode.aiHint')}</small>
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
            <div className="local-seats" style={boardColors(style)}>
              {([2, 3, 4] as const).map((count) => (
                <button
                  type="button"
                  key={count}
                  data-start={count === 2 ? 'pvp' : 'local-' + count}
                  data-players={count}
                  aria-describedby={count > 2 ? 'multiplayer-note' : undefined}
                  className={count === 2 ? 'mode pvp' : 'mode local'}
                  onClick={() => {
                    chooseMode('pvp')
                    begin('pvp', selectedLevel, 'B', count)
                  }}
                >
                  <span className="seat-symbols" aria-hidden="true">
                    {ALL_PLAYERS.slice(0, count).map((p) => (
                      <i key={p} data-player={p} />
                    ))}
                  </span>
                  <strong>
                    {count === 2 ? t('menu.mode.pvp') : t('multi.players', { count })}
                  </strong>
                </button>
              ))}
              <p id="multiplayer-note">{t('multi.note')}</p>
            </div>
            <div className="home-links">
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
              <button
                type="button"
                data-testid="history"
                data-start="history"
                onClick={() => setShowHistory(true)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 11a9 9 0 1 1 2.4 7M3 5v6h6M12 7v5l3 2" />
                </svg>
                {t('review.history')}
              </button>
            </div>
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
                <button type="button" onClick={() => begin('ai', selectedLevel, 'B')}>
                  {t('menu.ai.first')}
                </button>
                <button
                  type="button"
                  onClick={() => begin('ai', selectedLevel, Math.random() < 0.5 ? 'B' : 'R')}
                >
                  {t('menu.ai.random')}
                </button>
                <button type="button" onClick={() => begin('ai', selectedLevel, 'R')}>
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
      {showHistory && <MatchReview onClose={closeHistory} />}
      <ConfirmDialog
        open={!!pending}
        title={t('save.replaceTitle')}
        message={t('save.replaceBody')}
        confirmText={t('save.replace')}
        cancelText={t('common.cancel')}
        onConfirm={replace}
        onCancel={() => setPending(undefined)}
      />
    </SiteLayout>
  )
}
