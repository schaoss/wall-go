import { canBreak, playerHasMove } from '@/utils/player'
import type { Player, Cell } from '@/lib/types'

export function placingTurnIndex(totalPlaced: number, playerCount: number) {
  const round = Math.floor(totalPlaced / playerCount)
  const idx = totalPlaced % playerCount
  return round % 2 === 0 ? idx : playerCount - 1 - idx
}

export function advanceTurn(
  board: Cell[][],
  current: Player,
  players: readonly Player[],
  breaksUsed: readonly Player[] = [],
) {
  let idx = players.indexOf(current)
  for (let i = 0; i < players.length; i++) {
    idx = (idx + 1) % players.length
    const p = players[idx]
    if (playerHasMove(board, p, canBreak(players, breaksUsed, p))) {
      return { turn: p }
    }
  }
  return { turn: current, skipReason: 'allBlocked' as const }
}
