import type { ReactNode } from 'react'
import { directory, type Language } from '../site'
import { ruleCopy } from '../ruleCopy'
import RuleSteps from './ui/RuleSteps'
import SiteLayout, { NewGameIcon } from './ui/SiteLayout'
import { GuideLanguages } from './ui/LanguageThemeSwitcher'

export default function RulesPage({ language, tools }: { language: Language; tools?: ReactNode }) {
  const {
    code,
    translation: { menu, lesson, setup },
  } = language
  const copy = ruleCopy[code]
  const home = './' + directory(language)
  const tutorialLink = (
    <a data-guide-link="tutorial" href={home + '#rules-tutorial'}>
      <span className="link-label">
        {lesson.title} <span aria-hidden="true">→</span>
      </span>
    </a>
  )
  const links = (
    <div className="guide-actions">
      {tutorialLink}
      <a data-guide-link="modes" href={home + '#new-game'}>
        <NewGameIcon size={20} />
        <span className="link-label">{setup.title}</span>
      </a>
    </div>
  )

  return (
    <SiteLayout
      language={language}
      guide
      tools={<div id="guide-tools">{tools ?? <GuideLanguages language={language} />}</div>}
    >
      <main>
        <section className="guide-intro">
          <h1>{copy.heading}</h1>
          <p>{menu.intro}</p>
          {tutorialLink}
        </section>
        <div className="guide-steps">
          <RuleSteps language={language} />
        </div>
        <section className="guide-score">
          <svg viewBox="0 0 104 104" aria-hidden="true">
            <rect x="6" y="6" width="92" height="92" fill="var(--red-ink)" opacity=".12" />
            <path d="M6 52H98M52 6V98" stroke="var(--muted)" strokeDasharray="4 3" />
            <path d="M6 98V6H98" stroke="var(--ink)" strokeWidth="5" fill="none" />
            <path
              d="M5 98H50 M54 98H98V54 M98 50V5"
              stroke="var(--red-ink)"
              fill="none"
              strokeWidth="5"
            />
            <circle cx="29" cy="29" r="15" fill="var(--red-ink)" />
            {[
              [75, 29],
              [29, 75],
              [75, 75],
            ].map(([x, y]) => (
              <circle key={x + '-' + y} cx={x} cy={y} r="3.5" fill="var(--red-ink)" />
            ))}
          </svg>
          <div>
            <h2>{copy.example}</h2>
            <p>{copy.points}</p>
          </div>
        </section>
        <section className="guide-faq">
          <h2>{copy.tips}</h2>
          {copy.faq.map(([question, answer]) => (
            <div key={question}>
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </section>
        {links}
      </main>
    </SiteLayout>
  )
}
