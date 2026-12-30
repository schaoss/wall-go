import BoardStylePicker from './BoardStylePicker'
import { writePreference } from '../../lib/preferences'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { directory, languages } from '../../site'

export default function LanguageThemeSwitcher({
  clock,
  dark,
  setDark,
}: {
  clock?: string
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { i18n, t } = useTranslation()
  const [open, setOpen] = useState(false)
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
  return (
    <div className="flex gap-1 items-center">
      <BoardStylePicker clock={clock} />
      <button
        type="button"
        className="tool"
        aria-label={t('nav.theme')}
        aria-pressed={dark}
        onClick={() => setDark((d) => !d)}
      >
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
          aria-label={t('nav.language')}
          className="tool"
          onClick={() => setOpen(!open)}
        >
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
          <span className="current-language">
            {languages.find((l) => l.code === i18n.language)?.label}
          </span>
        </button>
        <nav
          hidden={!open}
          aria-label={t('nav.language')}
          className="absolute right-0 mt-1 w-36 max-h-[calc(100dvh-80px)] overflow-auto bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-lg z-50"
        >
          {languages.map((lang) => (
            <a
              key={lang.code}
              href={'./' + directory(lang)}
              lang={lang.code}
              hrefLang={lang.code}
              aria-current={lang.code === i18n.language ? 'page' : undefined}
              className="block px-4 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 aria-current:font-bold"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
                e.preventDefault()
                writePreference('i18nextLng', lang.code)
                i18n.changeLanguage(lang.code)
                close()
              }}
            >
              {lang.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  )
}
