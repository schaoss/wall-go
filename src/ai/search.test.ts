import { expect, it } from 'vitest'
import { line } from '@/test/positions'
import { playing, seeded } from '@/test/fixtures'
import { applyAction, legalTurns } from '@/utils/rules'
import { choose } from './search'
import { evaluate, positionScorer } from './evaluation'
import type { GameSnapshot, Player } from '@/lib/types'

const wins = [2, 5, 9, 10, 11, 12, 13, 14, 16, 20, 23, 24, 31, 33, 38]
const traps = [1, 3, 4, 6, 7, 8, 15, 17, 18, 19, 21, 22, 25, 26, 27]
it.each([...wins, ...traps])(
  'takes an available win or avoids ending in a loss, seed %i',
  (seed) => {
    const game = line(seed)
    const s = game[game.length - 1]
    const results = legalTurns(s).map((a) => applyAction(s, a)?.result)
    const win = wins.includes(seed)
    expect(results.some((result) => result?.winner === s.turn)).toBe(win)
    expect(results.some((result) => !result)).toBe(true)
    if (!win) expect(results.some((result) => result?.winner)).toBe(true)
    for (const level of ['easy', 'middle', 'hard'] as const) {
      const { action } = choose(s, level, seeded(seed))
      const next = applyAction(s, action!)!
      if (win) expect(next.result?.winner).toBe(s.turn)
      else expect(next.result?.winner).toBeUndefined()
    }
  },
)

it('inverts the score when colors swap and retains a legal move on deadline', () => {
  const s = playing()
  const score = evaluate(s)
  for (const c of s.board.flat()) if (c.stone) c.stone = c.stone === 'B' ? 'R' : 'B'
  expect(evaluate(s)).toBeCloseTo(-score)
  const reply = choose(s, 'hard', seeded(11), 0)
  expect(reply.timedOut).toBe(true)
  expect(legalTurns(s)).toContainEqual(reply.action)
})

it('scores every preview like the applied turn, without mutating the board or later candidates', () => {
  const states = line(79)
  for (const i of [0, 1, 2, 3, 4, 18, states.length - 1]) {
    const state = states[i]
    const original = JSON.stringify(state.board)
    const score = positionScorer(state)
    for (const action of legalTurns(state)) {
      expect(score(action)).toBe(evaluate(applyAction(state, action)!))
    }
    expect(score()).toBe(evaluate(state))
    expect(JSON.stringify(state.board)).toBe(original)
  }
})

it('keeps the previous Easy, Medium and Hard decisions one tier lower', () => {
  const s = line(79)[18]
  // Reference choices from the released engine at 47e6a86 with the same seed.
  expect(choose(s, 'beginner', seeded(7))).toMatchObject({
    depth: 1,
    action: { from: { x: 1, y: 1 }, pos: { x: 0, y: 0 }, followUp: { dir: 'bottom' } },
  })
  expect(choose(s, 'easy', seeded(7))).toMatchObject({
    depth: 1,
    action: { from: { x: 1, y: 3 }, pos: { x: 2, y: 4 }, followUp: { dir: 'left' } },
  })
  expect(choose(s, 'middle', seeded(7))).toMatchObject({
    depth: 3,
    action: { from: { x: 1, y: 3 }, pos: { x: 2, y: 4 }, followUp: { dir: 'top' } },
  })
})

// Independent of candidate ranking. Check every legal defense and require
// an actual win before the horizon, even if the evaluation favors the mover.
function canForceWin(s: GameSnapshot, side: Player, plies: number): boolean {
  if (s.result) return s.result.winner === side
  if (!plies) return false
  const actions = legalTurns(s)
  const wins = (a: (typeof actions)[number]) => canForceWin(applyAction(s, a)!, side, plies - 1)
  return s.turn === side ? actions.some(wins) : actions.every(wins)
}
it('Hard finds a five-ply win that the former Hard misses', () => {
  const s = line(79)[49]
  expect(s.turn).toBe('B')
  const hard = choose(s, 'hard', seeded(7))
  const medium = choose(s, 'middle', seeded(7))
  expect(hard.depth).toBe(5)
  expect(hard.timedOut).toBe(false)
  const next = applyAction(s, hard.action!)!
  expect(canForceWin(next, s.turn, 2)).toBe(false)
  expect(canForceWin(next, s.turn, 4)).toBe(true)
  expect(canForceWin(applyAction(s, medium.action!)!, s.turn, 4)).toBe(false)
})
