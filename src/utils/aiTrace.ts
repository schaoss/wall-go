import type { Cell, PlayerAction, Pos, WallDir } from '@/lib/types'
import { destinations, isLegalMove } from './move'

export interface AiTrace {
  path: Pos[]
  wall?: WallDir
}

// The engine submits endpoints. Reconstruct the first shortest route in
// the same order as destinations, using the board before this turn.
export function traceAction(board: Cell[][], action: PlayerAction): AiTrace {
  const { from, pos } = action
  const path = [pos]
  if (action.type === 'move' && from) {
    if (Math.abs(from.x - pos.x) + Math.abs(from.y - pos.y) === 2) {
      const via = destinations(board, from, 1).find((step) => isLegalMove(step.pos, pos, board, 1))
      if (via) path.unshift(via.pos)
    }
    path.unshift(from)
  }
  return { path, wall: action.followUp?.dir ?? action.dir }
}

export const wallArrow: Record<WallDir, string> = { top: '↑', left: '←', right: '→', bottom: '↓' }
