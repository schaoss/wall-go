import type { ReactNode } from 'react'
import { directory, type Language } from '../site'
import { ruleCopy } from '../ruleCopy'
import MultiplayerRules from './ui/MultiplayerRules'
import { Diagram } from './ui/RuleDialog'
import SiteLayout from './ui/SiteLayout'
import { GuideLanguages } from './ui/LanguageThemeSwitcher'

export default function RulesPage({ language, tools }: { language: Language; tools?: ReactNode }) {
  const {
    code,
    translation: { menu, rule, lesson, multi },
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
      <a data-guide-link="modes" href={home + '#rules-play'}>
        <span className="link-label">{lesson.play}</span>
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
        <div className="rule-comparison">
          <p>{multi.duelNote}</p>
          <p>{multi.note}</p>
        </div>
        {[3, 4].map((count) => (
          <details className="variant-guide" key={count}>
            <summary>
              {multi.players.replace('{{count}}', String(count))}
              {count === 4 && <small>{multi.house}</small>}
            </summary>
            <MultiplayerRules count={count} language={language} />
          </details>
        ))}
        <h2>
          {menu.mode.pvp} · {menu.mode.ai}
        </h2>
        <div className="guide-steps">
          {rule.content.split('\n\n').map((part, index) => {
            const [title, ...lines] = part.split('\n')
            return (
              <section key={index}>
                <div>
                  <h2>
                    <span aria-hidden="true">0{index + 1}</span>
                    {title}
                  </h2>
                  <Diagram index={index} />
                </div>
                <p>{lines.join('\n')}</p>
              </section>
            )
          })}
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
