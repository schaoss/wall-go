import type { Cell, Player, PlayerAction, Pos, WallDir } from '@/lib/types'
import { destinations, isLegalMove } from './move'

export interface AiTrace {
  side?: Player
  breakStep?: number
  path: Pos[]
  wall?: WallDir
}

// Mixed paths carry their exact intermediate square. For ordinary moves,
// reconstruct the first shortest route using the board before this turn.
export function traceAction(board: Cell[][], action: PlayerAction): AiTrace {
  const { from, pos } = action
  if (from && action.followUp?.type === 'move') {
    return {
      path: [from, pos, action.followUp.pos],
      breakStep: action.breakWall ? 1 : 2,
      wall: action.followUp.followUp?.dir,
    }
  }
  const path = [pos]
  if (action.type === 'move' && from) {
    if (Math.abs(from.x - pos.x) + Math.abs(from.y - pos.y) === 2) {
      const via = destinations(board, from, 1).find((step) => isLegalMove(step.pos, pos, board, 1))
      if (via) path.unshift(via.pos)
    }
    path.unshift(from)
  }
  return {
    path,
    ...(action.breakWall && { breakStep: 1 }),
    wall: action.followUp?.dir ?? action.dir,
  }
}

export const wallArrow: Record<WallDir, string> = { top: '↑', left: '←', right: '→', bottom: '↓' }
