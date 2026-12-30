import { budgets } from '../src/lib/types'
import { line } from '../src/test/positions'
import { legalTurns } from '../src/utils/rules'

const samples = Array.from({ length: 10 }, (_, i) => {
  const game = line(i + 1)
  return [game[4 + (i % 2)], game[Math.floor(game.length / 2)], game[game.length - 1]]
}).flat()
console.log(
  JSON.stringify({
    budgets,
    samples: samples.map((state) => ({ state, legal: legalTurns(state) })),
  }),
)
