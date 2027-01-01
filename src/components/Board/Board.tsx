import { useGridKeys } from './useGridKeys'
import { useTranslation } from 'react-i18next'
import { memo, useMemo, type ReactNode } from 'react'
import { Artwork } from './Artwork'
import { useBoardStyle, boardColors } from '@/lib/boardStyles'
import type { GameSnapshot, Pos, WallDir } from '@/lib/types'
import { same } from '@/utils/move'
import { breakDestinations } from '@/utils/rules'
import { getTerritoryMap } from '@/utils/territory'
import Cell from './Cell'
import { useTouchMove } from './useTouchMove'

export interface BoardInput {
  placeStone?: (pos: Pos) => void
  selectStone?: (pos: Pos) => void
  moveTo?: (pos: Pos) => void
  buildWall?: (pos: Pos, dir: WallDir) => void
}

interface BoardProps extends BoardInput {
  position: GameSnapshot
  guide?: { pos: Pos; other?: Pos; dirs?: WallDir[] }
  keyboard?: boolean
  children?: ReactNode
}

function Board({ position, guide, children, keyboard = false, ...input }: BoardProps) {
  const { board, turn, phase, selected, legal } = position
  const { t } = useTranslation()
  const keys = useGridKeys(
    keyboard,
    phase === 'finished',
    selected && input.selectStone ? () => input.selectStone?.(selected) : undefined,
  )
  const touch = useTouchMove(input.moveTo)
  const style = useBoardStyle((s) => s.style)
  const territory = useMemo(() => getTerritoryMap(board), [board])
  return (
    <div
      data-testid="board-container"
      className="board-frame"
      data-board-style={style}
      style={boardColors(style)}
    >
      <Artwork board={board} style={style} territory={territory} />
      <div
        data-testid="board-grid"
        className="board-grid"
        aria-label={
          keyboard
            ? 'Wall Go · ' +
              t(position.players.length > 2 ? 'multi.keyboard' : 'game.board.keyboard')
            : undefined
        }
        {...keys}
        {...touch}
      >
        {board.map((row, y) => (
          <div role={keyboard ? 'row' : undefined} className="contents" key={y}>
            {row.map((cell, x) => {
              const pos = { x, y }
              const target = same(guide?.pos, pos) || same(guide?.other, pos)
              return (
                <Cell
                  key={x + ',' + y}
                  t={t}
                  keyboard={keyboard}
                  board={board}
                  cell={cell}
                  pos={pos}
                  phase={phase}
                  turn={turn}
                  selected={same(selected, pos)}
                  canBreak={
                    !!input.selectStone &&
                    phase === 'playing' &&
                    cell.stone === turn &&
                    breakDestinations(position, pos).length > 0
                  }
                  legal={legal.has(x + ',' + y)}
                  territory={territory[y][x]}
                  guide={target}
                  guideDirs={guide?.dirs}
                  {...(!guide || target ? input : {})}
                />
              )
            })}
          </div>
        ))}
        {children}
      </div>
    </div>
  )
}

// Clock ticks and unrelated dialogs leave all 49 cells untouched.
export default memo(Board)
