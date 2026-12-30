import { useMemo, type ReactNode } from 'react'
import { BOARD_SIZE, type GameSnapshot, type Pos, type WallDir } from '@/lib/types'
import { same } from '@/utils/move'
import { getTerritoryMap } from '@/utils/territory'
import Cell from './Cell'

export interface BoardInput {
  placeStone?: (pos: Pos) => void
  selectStone?: (pos: Pos) => void
  moveTo?: (pos: Pos) => void
  buildWall?: (pos: Pos, dir: WallDir) => void
}

interface BoardProps extends BoardInput {
  position: GameSnapshot
  guide?: { pos: Pos; dir?: WallDir }
  children?: ReactNode
}

const files = Array.from({ length: BOARD_SIZE }, (_, x) => String.fromCharCode(65 + x))

export default function Board({ position, guide, children, ...input }: BoardProps) {
  const { board, turn, phase, selected, legal } = position
  const territory = useMemo(() => getTerritoryMap(board), [board])
  return (
    <div data-testid="board-container" className="board-frame">
      <div aria-hidden="true" className="board-files">
        {files.map((file) => (
          <span key={file}>{file}</span>
        ))}
      </div>
      <div aria-hidden="true" className="board-ranks">
        {files.map((file, i) => (
          <span key={file}>{BOARD_SIZE - i}</span>
        ))}
      </div>
      <div data-testid="board-grid" className="board-grid">
        {board.map((row, y) =>
          row.map((cell, x) => {
            const pos = { x, y }
            const target = same(guide?.pos, pos)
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
                guideDir={guide?.dir}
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
