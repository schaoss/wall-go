import type { GameSnapshot, Player, PlayerAction } from '@/lib/types'
import { applyAction, legalTurns } from '@/utils/rules'

// Independent of candidate ranking. Check every legal defense and require
// an actual win before the horizon, even if the evaluation favors the mover.
export function canForceWin(s: GameSnapshot, side: Player, plies: number): boolean {
  if (s.result) return s.result.winner === side
  if (!plies) return false
  const actions = legalTurns(s)
  if (!actions.length) return false
  const wins = (a: (typeof actions)[number]) => canForceWin(applyAction(s, a)!, side, plies - 1)
  return s.turn === side ? actions.some(wins) : actions.every(wins)
}

// A concession ends with a sole opponent winning now or lets the next
// active opponent win in one turn. This check excludes tied finishes.
export function concedes(s: GameSnapshot, action: PlayerAction) {
  const next = applyAction(s, action)!
  if (next.result) return !!next.result.winner && next.result.winner !== s.turn
  return (
    next.turn !== s.turn &&
    legalTurns(next).some((reply) => applyAction(next, reply)?.result?.winner === next.turn)
  )
}
