import { useMemo, type ReactNode } from 'react'
import { Artwork } from './Artwork'
import { useBoardStyle, boardColors } from '@/lib/boardStyles'
import type { GameSnapshot, Pos, WallDir } from '@/lib/types'
import { same } from '@/utils/move'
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
  children?: ReactNode
}

export default function Board({ position, guide, children, ...input }: BoardProps) {
  const { board, turn, phase, selected, legal } = position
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
      <div data-testid="board-grid" className="board-grid" {...touch}>
        {board.map((row, y) =>
          row.map((cell, x) => {
            const pos = { x, y }
            const target = same(guide?.pos, pos) || same(guide?.other, pos)
            return (
              <Cell
                key={x + ',' + y}
                board={board}
                cell={cell}
                pos={pos}
                phase={phase}
                turn={turn}
                selected={same(selected, pos)}
                legal={legal.has(x + ',' + y)}
                territory={territory[y][x]}
                guide={target}
                guideDirs={guide?.dirs}
                {...(!guide || target ? input : {})}
              />
            )
          }),
        )}
        {children}
      </div>
    </div>
  )
}
