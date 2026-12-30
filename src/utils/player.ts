import type { Player, Cell } from '@/lib/types'
import { getLegalWallActions } from './wall'

// Staying still is legal. If no side is open, movement is also impossible.
export function playerHasMove(board: Cell[][], player: Player): boolean {
  return board.some((row, y) =>
    row.some((cell, x) => cell.stone === player && getLegalWallActions(board, x, y).length > 0),
  )
}
