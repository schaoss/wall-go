import type { Language } from '@/site'
import { ALL_PLAYERS } from '@/lib/types'
import { placingTurnIndex } from '@/store/actions'

export function BreakIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M4 20V4h9l-4 8h5l-5 8ZM18 4h2v16h-7l5-11h-4Z" />
    </svg>
  )
}

// The four diagrams follow the same setup, movement, clock and scoring
// sections as the illustrated guide in each language.
function Diagram({ index, empty }: { index: number; empty: boolean }) {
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
          {index === 0 && !empty && (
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

function PlacementOrder({ count, language }: { count?: number; language: Language }) {
  const { game, multi, setup } = language.translation
  const colors = [game.red, game.blue, multi.green, multi.yellow]
  return (
    <div className="setup-order">
      <ul className="seat-symbols">
        {ALL_PLAYERS.slice(0, count ?? 4).map((side, idx) => (
          <li key={side}>
            <i data-player={side} aria-hidden="true" />
            {colors[idx]}
          </li>
        ))}
      </ul>
      {(count ? [count] : [2, 3, 4]).map((n) => {
        const order = Array.from({ length: n * 2 }, (_, i) => placingTurnIndex(i, n))
        return (
          <div className="placement" key={n} data-players={n}>
            <span>{count ? setup.order : multi.players.replace('{{count}}', String(n))}</span>
            <span className="sequence seat-symbols" aria-hidden="true">
              {order.map((idx, turn) => (
                <span key={turn}>
                  <i data-player={ALL_PLAYERS[idx]} />
                </span>
              ))}
            </span>
            <span className="sr-only">{order.map((idx) => colors[idx]).join(', ')}</span>
          </div>
        )
      })}
    </div>
  )
}

// The guide compares all player counts. A match shows only its own rules.
export default function RuleSteps({ language, count }: { language: Language; count?: number }) {
  const { rule, multi } = language.translation
  const duel = count === undefined || count === 2
  const group = count !== 2
  const steps = [
    {
      title: rule.setup,
      content: (
        <>
          <p>{rule.opening}</p>
          {duel && (
            <p>
              {!count && <strong>{rule.two} </strong>}
              {rule.duelSetup}
            </p>
          )}
          {group && (
            <p>
              {!count && <strong>{rule.many} </strong>}
              {rule.groupSetup}
            </p>
          )}
          <PlacementOrder count={count} language={language} />
        </>
      ),
    },
    {
      title: rule.move,
      content: (
        <>
          <p>{rule.movement}</p>
          {duel && (
            <p>
              {!count && <strong>{rule.two} </strong>}
              {rule.fixed}
            </p>
          )}
          {group && (
            <p className="break-legend">
              <BreakIcon />
              {!count && <strong>{rule.many} </strong>}
              {multi.breakRule}
            </p>
          )}
        </>
      ),
    },
    {
      title: rule.time,
      content: (
        <>
          <p>{rule.timer}</p>
          {group && (
            <p>
              {!count && <strong>{rule.many} </strong>}
              {rule.forced}
            </p>
          )}
        </>
      ),
    },
    { title: rule.score, content: <p>{rule.scoring}</p> },
  ]
  return (
    <>
      {steps.map(({ title, content }, i) => {
        const heading = (
          <>
            <span aria-hidden="true">0{i + 1}</span>
            {title}
          </>
        )
        const diagram = <Diagram index={i} empty={!duel} />
        return (
          <section key={title}>
            {count ? (
              <>
                {diagram}
                <h3>{heading}</h3>
              </>
            ) : (
              <div className="step-heading">
                <h2>{heading}</h2>
                {diagram}
              </div>
            )}
            <div className="rule-copy">{content}</div>
          </section>
        )
      })}
    </>
  )
}
