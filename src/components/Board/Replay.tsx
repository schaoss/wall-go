import { useTranslation } from 'react-i18next'
import { colorName } from '@/lib/playerNames'
import type { Player, Pos, WallDir } from '@/lib/types'
import { wallArrow, type AiTrace } from '@/utils/aiTrace'
import { squareName } from '@/utils/region'

const offset: Record<WallDir, string> = {
  top: 'M-39 -50H39',
  bottom: 'M-39 50H39',
  left: 'M-50 -39V39',
  right: 'M50 -39V39',
}
const center = ({ x, y }: Pos) => [x * 100 + 50, y * 100 + 50].join(',')

// A read-only projection. Re-mounting this SVG restarts just the CSS animation.
export function ReplayMarks({ trail, side }: { trail: AiTrace[]; side: Player }) {
  return (
    <svg
      data-testid="ai-trace"
      className="ai-trace"
      data-player={side}
      viewBox="0 0 700 700"
      aria-hidden="true"
    >
      {trail.map(({ path, wall, side: actor, breakStep }, i) => {
        const to = path[path.length - 1]
        const wait = i * Math.min(850, 2800 / trail.length)
        const landing = wait + (path.length - 1) * 210
        const points = path.map(center).join(' ')
        return (
          <g key={i} data-player={actor ?? side}>
            {breakStep && (
              <g
                className="trace-land"
                style={{ animationDelay: wait + breakStep * 210 + 'ms' }}
                transform={
                  'translate(' +
                  (path[breakStep - 1].x + path[breakStep].x + 1) * 50 +
                  ',' +
                  (path[breakStep - 1].y + path[breakStep].y + 1) * 50 +
                  ')'
                }
              >
                <path d="M-10 -10L10 10M-10 10L10 -10" stroke="#fff8dc" strokeWidth={12} />
                <path d="M-10 -10L10 10M-10 10L10 -10" stroke="currentColor" strokeWidth={6} />
              </g>
            )}
            {path.length > 1 && (
              <g className="trace-move" style={{ animationDelay: wait + 'ms' }}>
                <polyline points={points} stroke="#fff8dc" strokeWidth="15" pathLength="1" />
                <polyline points={points} stroke="currentColor" strokeWidth="7" pathLength="1" />
                <circle
                  cx={path[0].x * 100 + 50}
                  cy={path[0].y * 100 + 50}
                  r="12"
                  fill="currentColor"
                  stroke="#fff8dc"
                  strokeWidth="4"
                />
              </g>
            )}
            <g transform={'translate(' + center(to) + ')'}>
              <g className="trace-land" style={{ animationDelay: landing + 'ms' }}>
                <circle r="40" stroke="#fff8dc" strokeWidth="10" />
                <circle r="40" stroke="currentColor" strokeWidth="5" />
              </g>
              {wall && (
                <g className="trace-wall" style={{ animationDelay: landing + 290 + 'ms' }}>
                  <path d={offset[wall]} stroke="#fff8dc" strokeWidth="21" />
                  <path d={offset[wall]} stroke="var(--piece)" strokeWidth="12" />
                </g>
              )}
            </g>
          </g>
        )
      })}
    </svg>
  )
}

export function ReplayButton({
  trail,
  replay,
  showSide = false,
}: {
  trail: AiTrace[]
  replay: () => void
  showSide?: boolean
}) {
  const { t } = useTranslation()
  const label = trail
    .map(({ path, wall, side, breakStep }) => {
      const cells =
        (side && showSide ? colorName(t, side) + ' ' : '') +
        path
          .map((p, i) => (breakStep === i ? t('multi.break') + ' ' : '') + squareName(p))
          .join(' → ')
      return wall ? cells + ' ' + wallArrow[wall] + ' ' + t('game.wall.' + wall) : cells
    })
    .join(' · ')
  return (
    <button type="button" className="replay" onClick={replay} data-testid="replay">
      <svg
        width="17"
        height="17"
        aria-hidden="true"
        viewBox="0 0 24 24"
        stroke="currentColor"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 4v6h6M3 10a9 9 0 1 1 1.4 7" />
      </svg>
      <strong>{t('game.replay')}</strong>
      <span aria-live="polite" aria-atomic="true">
        {label}
      </span>
    </button>
  )
}
