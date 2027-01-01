import { transitionTheme } from '../../lib/transitionTheme'
import { boardStyles } from '../../lib/boardStyles'
import BoardStylePicker, { PickerIcon } from './BoardStylePicker'
import { readPreference, writePreference } from '../../lib/preferences'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { useSiteTheme } from '../../lib/useSiteTheme'
import { detectLanguage, directory, languages, type Language } from '../../site'

export default function LanguageThemeSwitcher({
  clock,
  suggestLanguage = false,
  guide = false,
  dark,
  setDark,
}: {
  clock?: string
  suggestLanguage?: boolean
  guide?: boolean
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { i18n, t } = useTranslation()
  const preferred =
    suggestLanguage && i18n.language === 'en' && typeof window !== 'undefined'
      ? detectLanguage([readPreference('i18nextLng') || '', ...navigator.languages])
      : 'en'
  const suggestion = preferred !== 'en' && languages.find((lang) => lang.code === preferred)
  // A reader may have already opened the static menu on a slow connection.
  const [open, setOpen] = useState(
    () => guide && !!document.querySelector('#guide-tools details[open]'),
  )
  const selectRef = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    function dismiss(e: Event) {
      if (!selectRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  function selectLanguage(code: string) {
    i18n.changeLanguage(code)
    close()
  }
  return (
    <div className="flex gap-1 items-center">
      {suggestion && (
        <button
          type="button"
          className="language-suggestion"
          lang={suggestion.code}
          onClick={() => {
            writePreference('i18nextLng', suggestion.code)
            selectLanguage(suggestion.code)
          }}
        >
          {suggestion.label}
        </button>
      )}
      <BoardStylePicker clock={clock} />
      <button
        type="button"
        className="tool"
        aria-label={t('nav.theme')}
        title={t('nav.theme')}
        data-start="theme"
        aria-pressed={dark}
        onClick={() => transitionTheme(() => setDark((d) => !d))}
      >
        <ThemeIcon dark={dark} />
      </button>
      <div
        className="relative"
        ref={selectRef}
        onKeyDown={(e) => {
          if (open && e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }}
      >
        <button
          type="button"
          ref={trigger}
          aria-expanded={open}
          title={t('nav.language')}
          data-start="language"
          aria-label={t('nav.language')}
          className="tool"
          onClick={() => setOpen(!open)}
        >
          <LanguageIcon />
        </button>
        <nav hidden={!open} aria-label={t('nav.language')} className="language-list">
          <LanguageLinks current={i18n.language} guide={guide} onSelect={selectLanguage} />
        </nav>
      </div>
    </div>
  )
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      {dark ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      ) : (
        <path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z" />
      )}
    </svg>
  )
}

function LanguageIcon() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <circle cx="12" cy="12" r="9.5" />
      <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
      <path d="M3 9h18M3 15h18" />
    </svg>
  )
}

function LanguageLinks({
  current,
  guide,
  onSelect,
}: {
  current: string
  guide: boolean
  onSelect?: (code: string) => void
}) {
  return languages.map((lang) => (
    <a
      key={lang.code}
      href={'./' + directory(lang) + (guide ? 'rules/' : '')}
      lang={lang.code}
      hrefLang={lang.code}
      aria-current={lang.code === current ? 'page' : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
        writePreference('i18nextLng', lang.code)
        // Guides are standalone documents. In a game, keep the current turn intact.
        if (guide) return
        e.preventDefault()
        onSelect?.(lang.code)
      }}
    >
      {lang.label}
    </a>
  ))
}

// The static guide keeps its language links even if the interactive tools fail to load.
export function GuideLanguages({ language }: { language: Language }) {
  const label = language.translation.nav.language
  const { boards, nav, rule } = language.translation
  return (
    <div className="flex gap-1 items-center">
      <template>
        <button
          type="button"
          className="tool board-picker"
          aria-haspopup="dialog"
          title={boards.title}
          aria-label={boards.title}
          data-start="picker"
        >
          <PickerIcon />
        </button>
        <button
          type="button"
          className="tool"
          aria-label={nav.theme}
          title={nav.theme}
          data-start="theme"
        >
          <ThemeIcon dark={false} />
          <ThemeIcon dark />
        </button>
        <dialog aria-label={boards.title} className="game-dialog">
          <div className="board-options">
            <div className="options-title">
              <h2>{boards.title}</h2>
              <button type="button" aria-label={rule.close}>
                ×
              </button>
            </div>
            <div className="options-grid">
              {boardStyles.map((id) => (
                <button type="button" key={id} data-style={id}>
                  <img
                    loading="lazy"
                    className="board-art"
                    alt=""
                    width="800"
                    height="800"
                    src={'./assets/preview-' + id + '.svg'}
                  />
                  <span>
                    {boards[id]} <b aria-hidden="true">✓</b>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </dialog>
      </template>
      <details className="relative">
        <summary className="tool" aria-label={label} title={label}>
          <LanguageIcon />
        </summary>
        <nav aria-label={label} className="language-list">
          <LanguageLinks current={language.code} guide />
        </nav>
      </details>
    </div>
  )
}

export function GuideTools() {
  const theme = useSiteTheme()
  return <LanguageThemeSwitcher guide {...theme} />
}
