import { seatsFor } from '@/store/seats'
import { expect, it } from 'vitest'
import { playing, endgame } from '@/test/fixtures'
import { createEmptyBoard, makeInitialState } from '@/store/gameState'
import { advanceTurn } from '@/store/actions'
import { useGame } from '@/store'
import { applyAction, fallback, legalTurns } from './rules'

const from = { x: 0, y: 0 },
  pos = { x: 0, y: 1 },
  to = { x: 0, y: 2 }

it('uses the four fixed starts and snake order, including two consecutive blue clocks', () => {
  const s = makeInitialState()
  expect([s.board[1][1], s.board[5][5], s.board[5][1], s.board[1][5]].map((c) => c.stone)).toEqual([
    'R',
    'R',
    'B',
    'B',
  ])
  useGame.setState(useGame.getInitialState(), true)
  const turns = []
  for (let i = 0; i < 4; i++) {
    const current = useGame.getState()
    turns.push(current.turn)
    expect(
      current.play(
        fallback(current, () => 0),
        current.turnId,
      ),
    ).toBe(true)
    expect(useGame.getState().turnId).toBe(current.turnId + 1)
  }
  expect(turns.join('')).toBe('RBBR')
  expect(useGame.getState().turn).toBe('R')
})

it('supports 0, 1+1 and 2 steps, locks selection and charges one timer until the wall', () => {
  useGame.setState({ ...useGame.getInitialState(), ...playing() }, true)
  const s = useGame.getState()
  s.selectStone(from)
  s.moveTo(pos)
  s.selectStone({ x: 1, y: 1 })
  expect(useGame.getState().selected).toEqual(pos)
  expect(
    legalTurns(useGame.getState(), true).every(
      (a) => a.type === 'wall' && a.pos.x === 0 && a.pos.y === 1,
    ),
  ).toBe(true)
  s.moveTo(to)
  s.moveTo({ x: 0, y: 3 })
  expect(useGame.getState()).toMatchObject({ stepsTaken: 2, selected: to, turnId: s.turnId })
  expect(applyAction(playing(), { type: 'move', from, pos: to })?.board).toEqual(
    useGame.getState().board,
  )
  s.buildWall(to, 'right')
  expect(useGame.getState().turnId).toBe(s.turnId + 1)
  s.undo()
  expect(useGame.getState()).toMatchObject({ selected: to, stepsTaken: 2, turn: 'R' })
  s.redo()
  expect(useGame.getState().board[2][1].wallLeft).toBe('R')
  expect(applyAction(playing(), { type: 'wall', pos: from, dir: 'bottom' })?.turn).toBe('B')
})

it('permits a corner in two steps but not crossing a wall, stone or boundary', () => {
  const s = playing()
  const move = { type: 'move' as const, from: { x: 1, y: 1 }, pos: { x: 2, y: 2 } }
  expect(applyAction(s, move)?.stepsTaken).toBe(2)
  s.board[1][2].wallLeft = 'R'
  s.board[2][1].stone = 'B'
  expect(applyAction(s, move)).toBeNull()
  expect(applyAction(s, { type: 'wall', pos: from, dir: 'left' })).toBeNull()
  expect(applyAction(s, { type: 'wall', pos: { x: 8, y: 7 }, dir: 'right' })).toBeNull()
})

it('commits a complete AI action atomically or leaves the original board intact', () => {
  useGame.setState(
    {
      ...useGame.getInitialState(),
      ...playing(),
      seats: seatsFor({ mode: 'ai', side: 'R', level: 'middle' }),
    },
    true,
  )
  const s = useGame.getState()
  const move = { type: 'move' as const, from, pos }
  expect(s.play(move, s.turnId)).toBe(false)
  expect(s.play({ ...move, followUp: { type: 'wall', pos: from, dir: 'bottom' } }, s.turnId)).toBe(
    false,
  )
  expect(useGame.getState()).toBe(s)
  expect(s.play({ ...move, followUp: { type: 'wall', pos, dir: 'top' } }, s.turnId)).toBe(true)
  expect(useGame.getState()._history).toHaveLength(1)
  expect(useGame.getState().board[1][0]).toMatchObject({ stone: 'R', wallTop: 'R' })
  expect(s.board[0][0].stone).toBe('R')
  expect(s.play(fallback(s), s.turnId)).toBe(false)
  s.resetGame()
  expect(s.play(fallback(s), s.turnId)).toBe(false)
})

it('skips a sealed side and scores immediately at the final passage', () => {
  const board = createEmptyBoard()
  board[0][0].stone = 'B'
  board[0][1].wallLeft = 'R'
  board[1][0].wallTop = 'B'
  board[2][2].stone = 'R'
  expect(advanceTurn(board, 'R', ['R', 'B']).turn).toBe('R')
  const final = applyAction(endgame(), { type: 'wall', pos: { x: 3, y: 0 }, dir: 'right' })!
  expect(final).toMatchObject({
    phase: 'finished',
    result: { winner: 'R', score: { R: 28, B: 21 }, decidedBy: 'total' },
  })
  expect(legalTurns(final)).toEqual([])
})
