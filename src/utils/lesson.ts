import type { GameSnapshot, PlayerAction, Pos, WallDir } from '@/lib/types'
import { makeInitialState } from '@/store/gameState'
import { applyAction, select } from './rules'

type Step = {
  name: string
  type: 'place' | 'select' | 'move' | 'wall'
  pos: Pos
  dir?: WallDir
}
const corner = { x: 0, y: 0 }
const start = { x: 2, y: 0 }
const blue = { x: 6, y: 0 }
export const steps: Step[] = [
  { name: 'place', type: 'place', pos: start },
  { name: 'select', type: 'select', pos: start },
  { name: 'move', type: 'move', pos: corner },
  { name: 'build', type: 'wall', pos: corner, dir: 'bottom' },
  { name: 'stay', type: 'select', pos: corner },
  { name: 'close', type: 'wall', pos: corner, dir: 'right' },
]

function play(s: GameSnapshot, a: PlayerAction) {
  const next = applyAction(s, a)
  if (!next) throw Error('Illegal tutorial action: ' + JSON.stringify(a))
  return next
}

// Prepare immutable positions with the normal two-player rules. The index
// belongs to the lesson alone. No match clock, store, Worker or analytics.
export function lessonPositions() {
  let position = makeInitialState()
  for (const pos of [{ x: 6, y: 6 }, blue, { x: 0, y: 6 }])
    position = play(position, { type: 'place', pos })
  const frames = [position]
  for (const step of steps) {
    if (step.type === 'select') {
      const selection = select(position, step.pos)
      if (!selection) throw Error('Illegal tutorial selection')
      position = { ...position, ...selection }
    } else {
      position = play(position, { type: step.type, pos: step.pos, dir: step.dir })
    }
    if (step.name === 'build') position = play(position, { type: 'wall', pos: blue, dir: 'left' })
    frames.push(position)
  }
  return frames
}
