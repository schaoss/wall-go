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

// The static guide and the in-game dialog show the same seats and order.
export default function MultiplayerRules({
  count,
  language,
}: {
  count: number
  language: Language
}) {
  const { game, multi } = language.translation
  const colors = [game.red, game.blue, multi.green, multi.yellow]
  const order = Array.from({ length: count * 2 }, (_, i) => placingTurnIndex(i, count))
  return (
    <>
      {multi.rules.split('\n\n').map((section, i) => {
        const [title, ...lines] = section.split('\n')
        return (
          <section className="variant-section" key={title}>
            <h3>{title}</h3>
            <p>{lines.join('\n')}</p>
            {i === 0 && (
              <div className="setup-order">
                <ol className="seat-symbols">
                  {ALL_PLAYERS.slice(0, count).map((side, idx) => (
                    <li key={side}>
                      <i data-player={side} aria-hidden="true" />
                      {idx + 1} {colors[idx]}
                    </li>
                  ))}
                </ol>
                <strong aria-hidden="true">{order.map((idx) => idx + 1).join(' → ')}</strong>
                <span className="sr-only">{order.map((idx) => colors[idx]).join(', ')}</span>
              </div>
            )}
            {i === 1 && (
              <p className="break-legend">
                <BreakIcon />
                {multi.breakRule}
              </p>
            )}
          </section>
        )
      })}
    </>
  )
}
