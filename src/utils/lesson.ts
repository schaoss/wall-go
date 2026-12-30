import type { GameSnapshot, PlayerAction, Pos, WallDir } from '@/lib/types'
import { makeInitialState } from '@/store/gameState'
import { applyAction, select } from './rules'
import { traceAction, type AiTrace } from './aiTrace'

type Step =
  | { type: 'place' | 'move'; pos: Pos }
  | { type: 'select'; pos: Pos; alternative?: Pos }
  | { type: 'wall'; pos: Pos; dir: WallDir; alternative?: WallDir }
  | { type: 'count' | 'done' }
  | { type: 'sequence'; moves: LessonMove[] }

export interface LessonMove {
  side: GameSnapshot['turn']
  trace: AiTrace
  position: GameSnapshot
}

export interface LessonFrame {
  chapter: 'basics' | 'corner' | 'strategy' | 'endgame'
  name: string
  position: GameSnapshot
  step: Step
  reply?: AiTrace
  preview?: GameSnapshot
}

function play(s: GameSnapshot, a: PlayerAction) {
  const next = applyAction(s, a)
  if (!next) throw Error('Illegal tutorial action: ' + JSON.stringify(a))
  return next
}

function pick(s: GameSnapshot, pos: Pos) {
  const selection = select(s, pos)
  if (!selection) throw Error('Illegal tutorial selection')
  return { ...s, ...selection }
}

const at = (x: number, y: number): Pos => ({ x, y })
const wall = (pos: Pos, dir: WallDir): PlayerAction => ({ type: 'wall', pos, dir })
const turn = (from: Pos, pos: Pos, dir: WallDir): PlayerAction => ({
  type: 'move',
  from,
  pos,
  followUp: wall(pos, dir),
})

// One legal game, including the turns played on the way to the final puzzle.
// A preview shows a real alternative without committing it to the lesson's timeline.
export function lessonFrames() {
  const frames: LessonFrame[] = []
  let position = makeInitialState()
  let chapter: LessonFrame['chapter'] = 'basics'
  let reply: AiTrace | undefined
  function blue(action: PlayerAction) {
    reply = traceAction(position.board, action)
    position = play(position, action)
  }
  function teach(name: string, step: Step) {
    const frame: LessonFrame = { name, chapter, step, position, reply }
    frames.push(frame)
    reply = undefined
    switch (step.type) {
      case 'select':
        if (step.alternative) frame.preview = pick(position, step.alternative)
        position = pick(position, step.pos)
        break
      case 'wall':
        if (step.alternative) frame.preview = play(position, wall(step.pos, step.alternative))
        position = play(position, wall(step.pos, step.dir))
        break
      case 'place':
      case 'move':
        position = play(position, step)
    }
  }

  const a5 = at(0, 2),
    b6 = at(1, 1),
    b5 = at(1, 2),
    b4 = at(1, 3)
  const c7 = at(2, 0),
    c6 = at(2, 1),
    d6 = at(3, 1),
    d4 = at(3, 3)
  const e5 = at(4, 2),
    g3 = at(6, 4)
  for (const pos of [d4, a5, g3]) position = play(position, { type: 'place', pos })
  teach('place', { type: 'place', pos: d6 })
  teach('select', { type: 'select', pos: d6 })
  teach('move', { type: 'move', pos: c7 })
  teach('build', { type: 'wall', pos: c7, dir: 'left' })
  blue(wall(a5, 'top'))

  chapter = 'corner'
  teach('edge', { type: 'select', pos: c7 })
  teach('slide', { type: 'move', pos: c6 })
  teach('extend', { type: 'wall', pos: c6, dir: 'left' })
  blue(turn(at(5, 1), e5, 'right'))
  teach('gap', { type: 'select', pos: c6 })
  teach('approach', { type: 'move', pos: b5 })
  teach('close', { type: 'wall', pos: b5, dir: 'top', alternative: 'left' })
  teach('count', { type: 'count' })
  blue(turn(e5, at(4, 4), 'top'))

  chapter = 'strategy'
  teach('expand', { type: 'select', pos: b5, alternative: b6 })
  teach('advance', { type: 'move', pos: b4 })
  teach('divide', { type: 'wall', pos: b4, dir: 'bottom' })
  const moves: LessonMove[] = []
  teach('pause', { type: 'sequence', moves })

  // Continue the same position until D4–D3 is the last passage between colors.
  for (const action of [
    turn(a5, at(0, 4), 'top'),
    turn(at(5, 5), at(5, 3), 'bottom'),
    wall(g3, 'top'),
    turn(b4, at(2, 3), 'bottom'),
    wall(at(1, 5), 'right'),
  ]) {
    const side = position.turn
    const trace = traceAction(position.board, action)
    position = play(position, action)
    moves.push({ side, trace, position })
  }
  chapter = 'endgame'
  teach('stay', { type: 'select', pos: d4 })
  teach('finish', { type: 'wall', pos: d4, dir: 'bottom', alternative: 'top' })
  teach('done', { type: 'done' })
  return frames
}
