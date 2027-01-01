import { expect, it } from 'vitest'
import { AI_LEVELS, type PlayerAction } from '@/lib/types'
import { makeInitialState, snapshotFromState } from '@/store/gameState'
import { seeded } from '@/test/fixtures'
import { line } from '@/test/positions'
import { concedes } from '@/test/tactics'
import { traceAction } from '@/utils/aiTrace'
import { applyAction, legalTurns } from '@/utils/rules'
import { choose } from './search'
import { multiplayerScorer } from './multiplayer'
import { WIN } from './evaluation'

// Recreate the position from the original audit without sampling new mixed paths.
function greenWin() {
  const random = seeded(Math.imul(78, 0x9e3779b1))
  let state = makeInitialState(4)
  for (let i = 0; i < 50; i++) {
    const old = legalTurns(state).filter((a) => a.followUp?.type !== 'move')
    state = applyAction(state, old[Math.floor(random() * old.length)])!
  }
  return state
}

it('finds the F5 → E5 → D5 win missed by the original 28 choices', () => {
  const s = greenWin()
  expect(s.turn).toBe('G')
  const choices = legalTurns(s)
  const old = choices.filter((a) => a.followUp?.type !== 'move')
  expect(old).toHaveLength(28)
  expect(old.some((a) => applyAction(s, a)?.result?.winner === 'G')).toBe(false)
  const wins = choices.filter((a) => applyAction(s, a)?.result?.winner === 'G')
  expect(wins.map((a) => a.from?.x)).toEqual([1, 5])
  const win = wins.find((a) => a.from?.x === 5)!
  expect(win.breakWall).toBe(true)
  expect(traceAction(s.board, win)).toEqual({
    breakStep: 1,
    path: [
      { x: 5, y: 2 },
      { x: 4, y: 2 },
      { x: 3, y: 2 },
    ],
    wall: 'bottom',
  })
  expect(applyAction(s, win)?.result?.score).toEqual({ R: 10, B: 3, G: 20, Y: 6 })
  for (const level of ['easy', 'middle', 'hard'] as const) {
    const reply = choose(s, level, seeded(15))
    expect(applyAction(s, reply.action!)?.result?.winner).toBe('G')
    expect(reply.timedOut).toBe(false)
  }
})

it('rejects incomplete or forged break paths without spending the break', () => {
  const s = greenWin()
  const before = snapshotFromState(s)
  const a = legalTurns(s).find((a) => a.breakWall && a.followUp?.type === 'move')!
  for (const patch of [
    { followUp: undefined },
    { from: a.from },
    { breakWall: true },
    { pos: a.pos },
  ]) {
    expect(applyAction(s, { ...a, followUp: { ...a.followUp!, ...patch } })).toBeNull()
  }
  expect(s).toEqual(before)
})

it.each([3, 4] as const)(
  'returns complete %i-seat turns on a deadline and leaves inputs unchanged',
  (count) => {
    const positions = line(121, count)
    for (const s of [positions[0], positions[2 * count + 3], positions[positions.length - 1]]) {
      const before = snapshotFromState(s)
      const legal = legalTurns(s)
      for (const level of AI_LEVELS) {
        const expired = choose(s, level, seeded(3), 0)
        expect(expired.timedOut).toBe(true)
        expect(legal).toContainEqual(expired.action)
        const result = choose(s, level, seeded(3))
        expect(result.timedOut).toBe(false)
        expect(legal).toContainEqual(result.action)
        expect(applyAction(s, result.action!)?.stepsTaken).toBe(0)
      }
      expect(s).toEqual(before)
    }
  },
)

it('returns no action after the game ends', () => {
  const s = greenWin()
  const a = legalTurns(s).find((a) => applyAction(s, a)?.result)!
  expect(choose(applyAction(s, a)!, 'hard').action).toBeUndefined()
})

it.each([3, 4] as const)('uses the acting seat throughout %i-player setup', (count) => {
  const random = seeded(27)
  let s = makeInitialState(count)
  for (const side of [...s.players, ...[...s.players].reverse()]) {
    expect(s.turn).toBe(side)
    const level = AI_LEVELS[s.players.indexOf(side)]
    const reply = choose(s, level, random)
    expect(reply.timedOut).toBe(false)
    expect(reply.action?.type).toBe('place')
    s = applyAction(s, reply.action!)!
  }
  expect(s).toMatchObject({ phase: 'playing', turn: 'R', breaksUsed: [] })
})

it('plays a complete turn when Blue can only get out by breaking a wall', () => {
  const s = line(195, 3)[34]
  expect(s.turn).toBe('B')
  expect(legalTurns(s).every((a) => a.breakWall)).toBe(true)
  for (const level of AI_LEVELS) {
    const reply = choose(s, level, seeded(1))
    const next = applyAction(s, reply.action!)!
    expect(next.breaksUsed).toContain('B')
    expect(next.stepsTaken).toBe(0)
  }
})

it.each([
  [3, 23, 41],
  [3, 29, 51],
  [3, 40, 51],
  [3, 49, 49],
  [4, 24, 51],
  [4, 64, 64],
  [4, 70, 54],
] as const)('avoids conceding to the next of %i seats, seed %i turn %i', (count, seed, index) => {
  const s = line(seed, count)[index]
  const loses = (action: PlayerAction) => concedes(s, action)
  expect(legalTurns(s).some(loses)).toBe(true)
  for (const level of ['middle', 'hard'] as const)
    expect(loses(choose(s, level, seeded(1)).action!)).toBe(false)
})

it.each([
  [3, 11, 40, 'B'],
  [4, 1, 49, 'Y'],
] as const)(
  'defends against the next active player after skips in %i seats',
  (count, seed, index, side) => {
    const s = line(seed, count)[index]
    expect(s.players[(s.players.indexOf(s.turn) + 1) % count]).not.toBe(side)
    const actions = legalTurns(s)
    expect(actions.every((a) => applyAction(s, a)?.turn === side)).toBe(true)
    expect(actions.some((a) => concedes(s, a))).toBe(true)
    for (const level of ['middle', 'hard'] as const)
      expect(concedes(s, choose(s, level, seeded(1)).action!)).toBe(false)
  },
)

it('only awards draws to leaders tied on total and largest territory', () => {
  const s = makeInitialState(4)
  const score = multiplayerScorer(s.players)
  s.result = {
    finished: true,
    score: { R: 12, B: 10, G: 12, Y: 12 },
    largest: { R: 8, B: 10, G: 9, Y: 9 },
    tie: true,
    decidedBy: 'draw',
  }
  expect(score(s)).toEqual([-WIN, -WIN, 0, 0])
  s.result = {
    ...s.result,
    winner: 'Y',
    tie: false,
    decidedBy: 'largest',
    largest: { R: 8, B: 10, G: 9, Y: 10 },
  }
  expect(score(s)).toEqual([-WIN, -WIN, -WIN, WIN])
})
