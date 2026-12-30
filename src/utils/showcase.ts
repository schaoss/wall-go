import type { GameSnapshot, PlayerAction, Pos, WallDir } from '../lib/types'
import { makeInitialState } from '../store/gameState'
import { applyAction, fallback } from './rules'
import { traceAction, type AiTrace } from './aiTrace'

// The same legal midgame is used for the first frame, previews and link cards.
function opening() {
  let s = makeInitialState()
  const play = (a: PlayerAction) => {
    const next = applyAction(s, a)
    if (!next) throw Error('Invalid example turn')
    s = next
  }
  const at = (x: number, y: number): Pos => ({ x, y })
  for (const pos of [at(0, 0), at(6, 6), at(4, 4), at(3, 3)]) play({ type: 'place', pos })
  const wall = (pos: Pos, dir: WallDir): PlayerAction => ({ type: 'wall', pos, dir })
  play(wall(at(1, 1), 'right'))
  play(wall(at(5, 1), 'left'))
  play(wall(at(5, 5), 'top'))
  play(wall(at(1, 5), 'right'))
  play({ type: 'move', from: at(1, 1), pos: at(1, 2), followUp: wall(at(1, 2), 'right') })
  play(wall(at(5, 1), 'top'))
  play(wall(at(3, 3), 'left'))
  play(wall(at(4, 4), 'top'))
  play(wall(at(5, 5), 'right'))
  play(wall(at(1, 5), 'bottom'))
  return s
}

export const showcase = opening()

export interface DemoFrame {
  position: GameSnapshot
  last?: { side: GameSnapshot['turn']; trail: AiTrace[] }
  turnId: number
}
export function nextFrame({ position, turnId }: DemoFrame, action?: PlayerAction): DemoFrame {
  if (position.phase === 'finished') return { position: makeInitialState(), turnId: turnId + 1 }
  let next = action && applyAction(position, action)
  if (!next) {
    action = fallback(position)
    next = action && applyAction(position, action)
  }
  if (!action || !next) return { position: makeInitialState(), turnId: turnId + 1 }
  return {
    position: next,
    turnId: turnId + 1,
    last: { side: position.turn, trail: [traceAction(position.board, action)] },
  }
}
