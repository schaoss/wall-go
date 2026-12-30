import { expect, it } from 'vitest'
import { line } from '@/test/positions'
import { playing, seeded } from '@/test/fixtures'
import { applyAction, legalTurns } from '@/utils/rules'
import { choose, evaluate } from './search'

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
    for (const level of ['middle', 'hard'] as const) {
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
