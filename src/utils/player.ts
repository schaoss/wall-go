import type { Player, Cell, PlayerCounts } from '@/lib/types'
import { adjacentBreaks } from './move'
import { getLegalWallActions } from './wall'

export function emptyCounts(players: readonly Player[]): PlayerCounts {
  const counts: PlayerCounts = { R: 0, B: 0 }
  if (players.length > 2) {
    for (const player of players) counts[player] = 0
  }
  return counts
}

export function canBreak(players: readonly Player[], used: readonly Player[], player: Player) {
  return players.length > 2 && !used.includes(player)
}

// Every ordinary move starts at an open edge, where a wall could also be built.
export function playerHasMove(board: Cell[][], player: Player, mayBreak = false): boolean {
  return board.some((row, y) =>
    row.some(
      (cell, x) =>
        cell.stone === player &&
        (getLegalWallActions(board, x, y).length > 0 ||
          (mayBreak && adjacentBreaks(board, { x, y }).length > 0)),
    ),
  )
}
