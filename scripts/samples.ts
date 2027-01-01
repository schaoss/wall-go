import { budgets } from '../src/lib/types'
import { line } from '../src/test/positions'
import { legalTurns } from '../src/utils/rules'

const players = Number(process.argv[2] ?? 2)
if (players !== 2 && players !== 3 && players !== 4) throw Error('Choose 2, 3 or 4 players')
const samples = Array.from({ length: 10 }, (_, i) => {
  const game = line(i + 1, players)
  return [
    game[2 * players + (i % players)],
    game[Math.floor(game.length / 2)],
    game[game.length - 1],
  ]
}).flat()
console.log(
  JSON.stringify({
    budgets,
    samples: samples.map((state) => ({ state, legal: legalTurns(state) })),
  }),
)
