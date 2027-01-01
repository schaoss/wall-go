import { seatsFor } from '@/store/seats'
import { beforeEach, expect, it } from 'vitest'
import { useGame } from '@/store'
import { snapshotFromState } from '@/store/gameState'
import { playing } from '@/test/fixtures'
import { traceAction } from './aiTrace'

const a = { x: 0, y: 0 }
const b = { x: 1, y: 1 }
const c = { x: 0, y: 1 }

beforeEach(() => useGame.setState(useGame.getInitialState(), true))

it('replays a legal bend instead of crossing a wall or a stone', () => {
  const s = playing()
  const step = {
    type: 'move' as const,
    from: a,
    pos: b,
    followUp: { type: 'wall' as const, pos: b, dir: 'left' as const },
  }
  s.board[1][1].stone = null
  expect(traceAction(s.board, step)).toEqual({ path: [a, c, b], wall: 'left' })
  s.board[0][1].stone = null
  s.board[1][0].wallTop = 'B'
  expect(traceAction(s.board, step)).toEqual({ path: [a, { x: 1, y: 0 }, b], wall: 'left' })
})

it('remembers the exact side of an in-place wall only after accepting a computer reply', () => {
  useGame.setState({ ...playing(), seats: seatsFor({ mode: 'ai', side: 'R', level: 'middle' }) })
  const s = useGame.getState()
  const action = { type: 'wall' as const, pos: a, dir: 'right' as const }
  expect(s.play(action, s.turnId - 1)).toBe(false)
  expect(useGame.getState().aiTrail).toEqual([])
  expect(s.play(action, s.turnId)).toBe(true)
  expect(useGame.getState().aiTrail).toEqual([{ side: 'R', path: [a], wall: 'right' }])
  expect(snapshotFromState(useGame.getState())).not.toHaveProperty('aiTrail')
})

it('preserves consecutive placements through undo and redo, clearing on play or reset', () => {
  const s = useGame.getState()
  s.resetGame(2, seatsFor({ mode: 'ai', side: 'B', level: 'middle' }))
  s.placeStone(a)
  for (const pos of [c, { x: 0, y: 2 }]) {
    const current = useGame.getState()
    expect(current.play({ type: 'place', pos }, current.turnId)).toBe(true)
  }
  const trail = useGame.getState().aiTrail
  expect(trail.map((item) => item.path)).toEqual([[c], [{ x: 0, y: 2 }]])
  s.undo()
  expect(useGame.getState().aiTrail).toEqual([])
  s.redo()
  expect(useGame.getState().aiTrail).toEqual(trail)
  s.placeStone({ x: 0, y: 3 })
  expect(useGame.getState().aiTrail).toEqual([])
  s.undo()
  expect(useGame.getState().aiTrail).toEqual(trail)
  s.resetGame()
  expect(useGame.getState().aiTrail).toEqual([])
})

it('never labels a local timeout as an AI action', () => {
  const s = useGame.getState()
  s.play({ type: 'place', pos: a }, s.turnId)
  expect(useGame.getState().aiTrail).toEqual([])
})
