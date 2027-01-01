import { expect, it } from 'vitest'
import {
  BOARD_SIZE,
  WallDirArray,
  type Pos,
  type GameSnapshot,
  type PlayerAction,
} from '@/lib/types'
import { advanceTurn } from '@/store/actions'
import { makeInitialState, snapshotFromState } from '@/store/gameState'
import { seeded } from '@/test/fixtures'
import { line } from '@/test/positions'
import { checkGameEnd } from './game'
import { applyAction, breakDestinations, fallback, legalTurns, select } from './rules'
import { getTerritoryMap } from './territory'
import { isWallBetween } from './wall'

// Enumerate the manual controls one square at a time, independently of
// legalTurns. Different ordinary paths can reach the same final board.
function manualResults(s: GameSnapshot) {
  const results = new Set<string>()
  function walk(state: GameSnapshot, from: Pos) {
    for (const dir of WallDirArray) {
      const next = applyAction(state, { type: 'wall', pos: from, dir })
      if (next) results.add(JSON.stringify(next))
    }
    if (state.stepsTaken >= 2) return
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const pos = { x: from.x + dx, y: from.y + dy }
      for (const breakWall of [undefined, true] as const) {
        const step = applyAction(state, { type: 'move', from, pos, breakWall })
        if (step) walk(step, pos)
      }
    }
  }
  s.board.forEach((row, y) =>
    row.forEach((cell, x) => {
      if (cell.stone === s.turn) walk(s, { x, y })
    }),
  )
  return results
}

it.each([3, 4] as const)('generates the same %i-player results as manual controls', (count) => {
  const states = line(158, count)
  const orders = new Set<string>()
  for (const s of states.slice(2 * count)) {
    const actions = legalTurns(s)
    const outcomes = actions.map((action) => {
      if (action.followUp?.type === 'move') {
        orders.add(action.breakWall ? 'first' : 'second')
        if (action.from?.x === action.followUp.pos.x && action.from.y === action.followUp.pos.y)
          orders.add('return')
      }
      return JSON.stringify(applyAction(s, action))
    })
    expect(new Set(outcomes)).toEqual(manualResults(s))
    expect(legalTurns(s, true).every((a) => a.followUp?.type !== 'move')).toBe(true)
  }
  expect(orders).toEqual(new Set(['first', 'second', 'return']))
})

it.each([3, 4] as const)('places two stones per player in snake order for %i seats', (count) => {
  let state = makeInitialState(count)
  expect(state.board.flat().every((cell) => cell.stone === null)).toBe(true)
  expect(state.stonesLimit).toBe(2)
  const order = count === 3 ? 'RBGGBR' : 'RBGYYGBR'
  for (let i = 0; i < order.length; i++) {
    expect(state.turn).toBe(order[i])
    expect(state.phase).toBe('placing')
    state = applyAction(state, { type: 'place', pos: { x: i % count, y: Math.floor(i / count) } })!
  }
  expect(state.stonesPlaced).toEqual(
    count === 3 ? { R: 2, B: 2, G: 2 } : { R: 2, B: 2, G: 2, Y: 2 },
  )
  expect(state).toMatchObject({ phase: 'playing', turn: 'R', breaksUsed: [] })
  for (const turn of state.players) {
    expect(state.turn).toBe(turn)
    state = applyAction(
      state,
      fallback(state, () => 0),
    )!
  }
  expect(state.turn).toBe('R')
})

const from = { x: 0, y: 0 }
const pos = { x: 1, y: 0 }
const to = { x: 2, y: 0 }
const cross: PlayerAction = { type: 'move', from, pos, breakWall: true }

function corner(): GameSnapshot {
  const s = makeInitialState(3)
  s.phase = 'playing'
  s.board[0][0].stone = 'R'
  s.board[0][1].wallLeft = 'R'
  s.board[1][0].wallTop = 'B'
  s.board[3][3].stone = 'G'
  s.board[5][5].stone = 'B'
  return s
}

it('breaks exactly the crossed edge in each direction and leaves the old snapshot intact', () => {
  const s = makeInitialState(4)
  s.phase = 'playing'
  s.turn = 'Y'
  const center = { x: 3, y: 3 }
  s.board[3][3] = { ...s.board[3][3], stone: 'Y', wallLeft: 'R', wallTop: 'B' }
  s.board[3][4].wallLeft = 'G'
  s.board[4][3].wallTop = 'Y'
  const targets = breakDestinations(s, center)
  expect(targets).toHaveLength(4)
  const before = snapshotFromState(s)
  for (const target of targets) {
    const next = applyAction(s, { ...cross, from: center, pos: target })!
    expect(next).toMatchObject({ selected: target, stepsTaken: 1, breaksUsed: ['Y'], turn: 'Y' })
    expect(next.board[3][3].stone).toBeNull()
    expect(next.board[target.y][target.x].stone).toBe('Y')
    for (const edge of targets)
      expect(isWallBetween(next.board, center, edge)).toBe(edge !== target)
    const copy = snapshotFromState(next)
    copy.breaksUsed.push('B')
    expect(next.breaksUsed).toEqual(['Y'])
  }
  expect(s).toEqual(before)
})

it('shares the two-step budget between the ordinary step and the break, in either order', () => {
  for (const first of [true, false]) {
    const s = corner()
    s.board[0][1].wallLeft = first ? 'R' : null
    s.board[0][2].wallLeft = first ? null : 'B'
    s.board[0][3].wallLeft = 'G'
    const step = applyAction(s, first ? cross : { type: 'move', from, pos })!
    expect(step.stepsTaken).toBe(1)
    expect(breakDestinations(step, pos)).toEqual(first ? [] : [to])
    const moved = applyAction(step, {
      type: 'move',
      pos: to,
      ...(first ? {} : { breakWall: true }),
    })!
    expect(moved).toMatchObject({ stepsTaken: 2, selected: to, turn: 'R', breaksUsed: ['R'] })
    expect(moved.legal.size).toBe(0)
    expect(breakDestinations(moved, to)).toEqual([])
    expect(applyAction(moved, { type: 'move', pos })).toBeNull()
    expect(legalTurns(moved, true).every((a) => a.type === 'wall')).toBe(true)
    expect(applyAction(moved, { type: 'wall', pos: to, dir: 'bottom' })).toMatchObject({
      stepsTaken: 0,
      turn: 'B',
      breaksUsed: ['R'],
    })
  }
})

it('rejects occupied, absent or nonadjacent breaks, spent credits and breaks in classic games', () => {
  const s = corner()
  expect(applyAction(s, { ...cross, pos: to })).toBeNull()
  expect(applyAction(s, { ...cross, pos: from })).toBeNull()
  expect(applyAction(s, { type: 'move', from, pos })).toBeNull()
  expect(applyAction({ ...s, players: ['R', 'B'] }, cross)).toBeNull()
  expect(applyAction({ ...s, breaksUsed: ['R'] }, cross)).toBeNull()
  expect(applyAction({ ...s, breaksUsed: ['G'] }, cross)?.breaksUsed).toEqual(['G', 'R'])
  expect(applyAction(makeInitialState(3), { type: 'place', pos, breakWall: true })).toBeNull()
  s.board[0][1].stone = 'B'
  expect(applyAction(s, cross)).toBeNull()
  s.board[0][1].stone = null
  s.board[0][1].wallLeft = null
  expect(applyAction(s, cross)).toBeNull()
  expect(applyAction(s, { type: 'wall', pos: from, dir: 'right', breakWall: true })).toBeNull()
})

it('locks the moving piece and excludes unused breaks after two ordinary steps', () => {
  const s = corner()
  s.board[0][1].wallLeft = null
  s.board[0][3].wallLeft = 'B'
  s.board[6][6].stone = 'R'
  s.board[6][6].wallTop = 'G'
  const moved = applyAction(s, { type: 'move', from, pos })!
  const other = { x: 6, y: 6 }
  expect(breakDestinations(moved, other)).toEqual([])
  expect(applyAction(moved, { ...cross, from: other, pos: { x: 6, y: 5 } })).toBeNull()
  const second = applyAction(moved, { type: 'move', pos: to })!
  expect(second.breaksUsed).toEqual([])
  expect(breakDestinations(second, to)).toEqual([])
  expect(applyAction(second, { ...cross, from: to, pos: { x: 3, y: 0 } })).toBeNull()
})

it('keeps a trapped player in rotation only when a break is available', () => {
  const s = corner()
  expect(select(s, from)?.legal.size).toBe(0)
  expect(advanceTurn(s.board, 'G', s.players).turn).toBe('R')
  expect(advanceTurn(s.board, 'G', s.players, ['R']).turn).toBe('B')
  expect(select({ ...s, breaksUsed: ['R'] }, from)).toBeNull()
  s.board[0][1].stone = 'G'
  s.board[1][0].stone = 'B'
  expect(advanceTurn(s.board, 'G', s.players).turn).toBe('B')
  expect(select(s, from)).toBeNull()
})

it('spends a break on timeout only when forced and completes a wall at the landing square', () => {
  const s = corner()
  const auto = fallback(s, () => 0)
  expect(auto).toMatchObject({ ...cross, followUp: { type: 'wall', pos } })
  for (const action of legalTurns(s, true)) {
    expect(applyAction(s, action)).toMatchObject({ stepsTaken: 0, turn: 'B', breaksUsed: ['R'] })
  }
  expect(
    applyAction(s, { ...auto, followUp: { type: 'wall', pos: from, dir: 'right' } }),
  ).toBeNull()
  expect(s.board[0][1].wallLeft).toBe('R')
  s.board[3][2].stone = 'R'
  expect(legalTurns(s, true).every((action) => action.type === 'wall')).toBe(true)
  expect(legalTurns(s).some((action) => action.breakWall)).toBe(true)
})

it('keeps a green/yellow region contested and ranks only the top scorers by largest territory', () => {
  const { board, players } = makeInitialState(4)
  for (let y = 1; y < 4; y++) for (const cell of board[y]) cell.wallTop = 'R'
  board[0][0].stone = 'R'
  board[0][1].stone = 'B'
  board[0][1].wallLeft = 'G'
  board[1][0].stone = 'G'
  board[2][0].stone = 'Y'
  board[2][4].stone = 'Y'
  board[2][0].wallTop = null
  expect(checkGameEnd(board, players)).toMatchObject({
    finished: false,
    score: { R: 1, B: 6, G: 0, Y: 0 },
  })
  expect(getTerritoryMap(board)[1][1]).toBeNull()
  board[2][0].wallTop = 'Y'
  expect(getTerritoryMap(board).map((row) => row[0])).toEqual([
    'R',
    'G',
    'Y',
    null,
    null,
    null,
    null,
  ])
  expect(checkGameEnd(board, players)).toMatchObject({
    finished: true,
    score: { R: 1, B: 6, G: 7, Y: 7 },
    tie: true,
    decidedBy: 'draw',
  })
  board[2][3].wallLeft = 'B'
  expect(checkGameEnd(board, players)).toMatchObject({
    winner: 'G',
    largest: { R: 1, B: 6, G: 7, Y: 4 },
    decidedBy: 'largest',
  })
  board[1][3].wallLeft = 'G'
  expect(checkGameEnd(board, players)).toMatchObject({ winner: 'Y', decidedBy: 'total' })
})

it.each([3, 4] as const)(
  'completes a seeded %i-player match within the edge and break budget',
  (count) => {
    const random = seeded(158)
    let s = makeInitialState(count)
    const maxTurns = 2 * count + 2 * BOARD_SIZE * (BOARD_SIZE - 1) + count
    for (let i = 0; i < maxTurns && s.phase !== 'finished'; i++) {
      const choices = legalTurns(s)
      expect(choices.length).toBeGreaterThan(0)
      s = applyAction(s, choices[Math.floor(random() * choices.length)])!
      expect(s.stepsTaken).toBe(0)
    }
    expect(s.phase).toBe('finished')
    expect(new Set(s.breaksUsed).size).toBe(s.breaksUsed.length)
    expect(legalTurns(s)).toEqual([])
  },
)
