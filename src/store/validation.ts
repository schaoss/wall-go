import {
  BOARD_SIZE,
  WallDirArray,
  type Pos,
  type PlayerAction,
  type RecordedPlay,
  type GameSnapshot,
  type Seats,
} from '@/lib/types'
import { same } from '@/utils/move'
import { legalTurns } from '@/utils/rules'
import { aiLevel } from './seats'

export function validPos(p: Pos) {
  return !!p && [p.x, p.y].every((n) => Number.isInteger(n) && n >= 0 && n < BOARD_SIZE)
}

// Validate the bounded wire shape before applying any move. Only a mixed AI
// turn can have two explicit steps, and it must finish with exactly one wall.
function validAction(a: PlayerAction, automatic: boolean, mixed: boolean): boolean {
  if (!a || !validPos(a.pos)) return false
  if (a.breakWall !== undefined && (a.type !== 'move' || a.breakWall !== true)) return false
  if (a.type === 'place') return !a.followUp && !a.dir && !a.from
  if (a.type === 'wall') return !a.followUp && !!a.dir && WallDirArray.includes(a.dir)
  if (a.type !== 'move' || !a.from || !validPos(a.from) || a.dir) return false
  if (!automatic) return a.followUp === undefined
  const next = a.followUp
  if (mixed && next?.type === 'move')
    return same(next.from, a.pos) && validAction(next, true, false)
  return next?.type === 'wall' && same(next.pos, a.pos) && validAction(next, true, false)
}

export function validPlay(s: GameSnapshot, play: RecordedPlay, seats: Seats) {
  if (!play || s.turn !== play.side || typeof play.automatic !== 'boolean') return false
  const computer = !!aiLevel(seats, s.turn)
  const mixed = seats.length > 2 && seats.some((p) => p.controller === 'ai')
  const { action, automatic, source } = play
  if (computer && !automatic) return false
  if (mixed) {
    if (
      computer
        ? source !== 'ai' && source !== 'fallback'
        : source !== (automatic ? 'timeout' : 'manual')
    )
      return false
  } else if (source !== undefined) return false
  if (!validAction(action, automatic, mixed && source === 'ai')) return false
  if (automatic && (!computer || source === 'fallback') && action.type === 'move') {
    // A timeout can only cross a wall if no stone can build in place.
    return !!action.breakWall && !!legalTurns(s, true)[0]?.breakWall
  }
  return true
}
