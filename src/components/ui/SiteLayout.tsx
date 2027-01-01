import type { ReactNode } from 'react'
import { directory, type Language } from '../../site'
import { openRules } from '../../lib/analytics'
import Footer from './Footer'

export function Wordmark() {
  return (
    <span className="wordmark">
      Wall <span>Go</span>
    </span>
  )
}

export function NewGameIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v9M7.5 12h9" />
    </svg>
  )
}

export default function SiteLayout({
  language,
  guide = false,
  tools,
  children,
}: {
  language: Language
  guide?: boolean
  tools: ReactNode
  children: ReactNode
}) {
  const home = './' + directory(language)
  const { menu } = language.translation
  return (
    <div className={guide ? 'welcome guide' : 'welcome'}>
      <header>
        {guide ? (
          <a
            href={home}
            className="home-link"
            data-guide-link="home"
            aria-label={'Wall Go · ' + menu.home}
          >
            <span className="link-label">
              <span aria-hidden="true">←</span>
              <Wordmark />
            </span>
          </a>
        ) : (
          <a className="rules-link" href={home + 'rules/'} onClick={openRules}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
            </svg>
            {menu.rule}
          </a>
        )}
        {tools}
      </header>
      {children}
      <Footer language={language} />
    </div>
  )
}
