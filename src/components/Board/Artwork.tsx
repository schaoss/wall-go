import { memo } from 'react'
import { boards, type BoardStyle } from '../../lib/boardStyles'
import { BOARD_SIZE, type Cell, type Player } from '../../lib/types'
import { getTerritoryMap } from '../../utils/territory'

// The drawing, transparent controls and replay use 100 units per square.
// Only the drawing includes the 50-unit margin around the playing area.
const indices = Array.from({ length: BOARD_SIZE }, (_, i) => i)
const axes = indices.map((i) => 100 + i * 100)
const lines = [...indices, BOARD_SIZE]
  .map((i) => `M${50 + i * 100} 50v700M50 ${50 + i * 100}h700`)
  .join('')
const corners = ['12 12', '788 12', '788 788', '12 788']

function Frame({ style }: { style: BoardStyle }) {
  const palette = boards[style]
  const serif = style === 'ink' || style === 'chamber'
  return (
    <>
      <rect
        x="1"
        y="1"
        width="798"
        height="798"
        rx={style === 'classic' ? 30 : 4}
        fill={palette.frame}
        stroke={style === 'classic' ? palette.grid : palette.frame}
        strokeWidth="2"
      />
      {style === 'chamber' && (
        <>
          <rect x="3" y="3" width="794" height="794" fill="none" stroke="#af905e" strokeWidth="3" />
          <rect
            x="11"
            y="11"
            width="778"
            height="778"
            fill="none"
            stroke="#726744"
            strokeWidth="2"
          />
        </>
      )}
      {corners.map((corner, i) => (
        <g key={corner} transform={`translate(${corner}) rotate(${90 * i})`}>
          {style === 'chamber' && (
            <>
              <path d="M0 35L35 0M0 15L15 0M1 46L46 1" stroke="#b39a63" strokeWidth="2" />
              <path d="M20 14L26 20L20 26L14 20Z" fill="#dbbd7c" />
            </>
          )}
          {style === 'night' && (
            <path d="M32 52V32H52" stroke="#8996ae" strokeWidth="3" fill="none" />
          )}
        </g>
      ))}
      {style === 'ink' && (
        <g fill="none" stroke={palette.R} strokeWidth="2.7">
          <rect x="10" y="10" width="26" height="26" rx="3" />
          <path d="M14 17H31M22 17V32M15 24H30M16 26V31M29 26V31" />
        </g>
      )}
      <g
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={serif ? 'Georgia,serif' : 'monospace'}
        fontSize={serif ? 26 : 24}
        fontWeight={serif ? 500 : 600}
        fill={palette.text}
      >
        {axes.map((v, i) => (
          <g key={v}>
            <text x={v} y={style === 'chamber' ? 31 : 25}>
              {String.fromCharCode(65 + i)}
            </text>
            <text x={style === 'chamber' ? 30 : 24} y={v}>
              {BOARD_SIZE - i}
            </text>
          </g>
        ))}
      </g>
    </>
  )
}

// Match each extra player's stone outline to the badge on their walls.
const shapes = {
  G: 'M0 -34L30 20H-30Z',
  Y: 'M-25 -25H25V25H-25Z',
}

function Stone({ style, player }: { style: BoardStyle; player: Player }) {
  const color = boards[style][player]
  if (player === 'G' || player === 'Y') {
    const gold = style === 'chamber'
    return (
      <g strokeLinejoin="round">
        <path
          d={shapes[player]}
          fill={color}
          stroke={gold ? '#ccaf74' : color}
          strokeWidth={gold ? 2.5 : 5}
        />
        {gold && (
          <path
            d={shapes[player]}
            transform="scale(.6)"
            fill="none"
            stroke="#edcf93"
            strokeWidth="3"
          />
        )}
      </g>
    )
  }
  if (style === 'chamber')
    return (
      <>
        <circle r="35" fill={color} stroke="#ccaf74" strokeWidth="2.5" />
        <circle r="28" fill="none" stroke="#edcf93" strokeWidth="1.6" />
        {player === 'R' ? (
          <path
            d="M0 -16L13 0L0 16L-13 0ZM0 -7L6 0L0 7L-6 0Z"
            stroke="#edcf93"
            strokeWidth="2.4"
            fill="none"
          />
        ) : (
          <>
            <circle r="13" fill="none" stroke="#edcf93" strokeWidth="2.4" />
            <circle r="5" fill="#edcf93" />
          </>
        )}
      </>
    )
  if (style === 'night' && player === 'B')
    return <circle r="24" fill="none" stroke={color} strokeWidth="14" />
  return <circle r={style === 'classic' ? 33 : 32} fill={color} />
}

function Wall({ style, player }: { style: BoardStyle; player: Player }) {
  return (
    <>
      <WallBody style={style} player={player} />
      {(player === 'G' || player === 'Y') && (
        <path
          d={shapes[player]}
          transform="scale(.28)"
          fill={boards[style].face}
          stroke={boards[style][player]}
          strokeWidth="10"
          strokeLinejoin="round"
        />
      )}
    </>
  )
}

function WallBody({ style, player }: { style: BoardStyle; player: Player }) {
  const color = boards[style][player]
  if (style === 'chamber')
    return (
      <>
        <rect
          x="-43"
          y="-7"
          width="86"
          height="14"
          rx="2"
          fill={color}
          stroke="#ccaf74"
          strokeWidth="2"
        />
        <circle cx="-35" r="2" fill="#edcf93" />
        <circle cx="35" r="2" fill="#edcf93" />
      </>
    )
  if (style === 'night' && player === 'B')
    return <path d="M-46 -5H46M-46 5H46" stroke={color} strokeWidth="5" />
  if (style === 'ink') return <path d="M-47 0H47" stroke={color} strokeWidth="10" />
  return (
    <rect
      x="-44"
      y="-7"
      width="88"
      height="14"
      rx={style === 'classic' ? 5 : 2}
      fill={color}
      stroke={style === 'classic' ? 'white' : 'none'}
      strokeWidth="2"
    />
  )
}

function Grid({ style }: { style: BoardStyle }) {
  if (style === 'classic') return null
  const colors = boards[style]
  return (
    <>
      <path d={lines} fill="none" stroke={colors.grid} strokeWidth="1.7" />
      {style !== 'night' && (
        <rect
          x="50"
          y="50"
          width="700"
          height="700"
          stroke={style === 'ink' ? '#514f43' : '#b49d6f'}
          strokeWidth="3"
          fill="none"
        />
      )}
      {indices.slice(1).map((i) =>
        indices.slice(1).map((j) => (
          <g key={i + '-' + j} transform={`translate(${50 + 100 * i} ${50 + 100 * j})`}>
            {style === 'night' && <path d="M-5 0H5M0 -5V5" stroke="#76849f" strokeWidth="2.4" />}
            {style === 'chamber' && <path fill="#ad9969" d="M-3 0L0 -3L3 0L0 3Z" />}
            {style === 'ink' && [2, 5].includes(i) && [2, 5].includes(j) && (
              <circle r="4" fill="#675e50" />
            )}
          </g>
        )),
      )}
    </>
  )
}

type Props = {
  board: Cell[][]
  style: BoardStyle
  territory?: ReturnType<typeof getTerritoryMap>
  label?: string
}
export const Artwork = memo(function Artwork({
  board,
  style,
  territory = getTerritoryMap(board),
  label,
}: Props) {
  const colors = boards[style]
  const classic = style === 'classic'
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 800"
      className="board-art"
      data-board-style={style}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <Frame style={style} />
      {!classic && <rect x="50" y="50" width="700" height="700" fill={colors.face} />}
      {territory.map((row, y) =>
        row.map((owner, x) => {
          if (!classic && !owner) return null
          const inset = classic ? 3 : 0
          return (
            <rect
              key={x + '-' + y}
              x={axes[x] - 50 + inset}
              y={axes[y] - 50 + inset}
              width={100 - 2 * inset}
              height={100 - 2 * inset}
              rx={classic ? 13 : 0}
              fill={owner ? colors.land[owner] : colors.face}
              stroke={classic ? colors.grid : 'none'}
              strokeWidth="1.5"
            />
          )
        }),
      )}
      <Grid style={style} />
      {board.map((row, y) =>
        row.map(({ stone, wallLeft, wallTop }, x) => {
          if (!stone && !wallLeft && !wallTop) return null
          return (
            <g
              key={x + '-' + y}
              data-square={x + '-' + y}
              transform={`translate(${axes[x]} ${axes[y]})`}
            >
              {stone && (
                <g className="disc" data-player={stone}>
                  <Stone player={stone} style={style} />
                </g>
              )}
              {wallTop && (
                <g className="wall top" data-player={wallTop} transform="translate(0 -50)">
                  <Wall player={wallTop} style={style} />
                </g>
              )}
              {wallLeft && (
                <g
                  className="wall left"
                  data-player={wallLeft}
                  transform="translate(-50 0) rotate(90)"
                >
                  <Wall player={wallLeft} style={style} />
                </g>
              )}
            </g>
          )
        }),
      )}
    </svg>
  )
})
