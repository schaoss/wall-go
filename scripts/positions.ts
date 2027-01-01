import { isDeepStrictEqual } from 'node:util'
import { AI_LEVELS } from '../src/lib/types'
import { line } from '../src/test/positions'
import { choose } from '../src/ai/search'
import { seeded } from '../src/test/fixtures'
import { applyAction, legalTurns } from '../src/utils/rules'

const random = seeded(1999)
const players = Number(process.argv[2] ?? 2)
if (players !== 2 && players !== 3 && players !== 4) throw Error('Choose 2, 3 or 4 players')
let count = 0
const seen = new Set<string>()
const start = Date.now()
for (let seed = 500; count < 1000; seed++) {
  for (const position of line(seed, players)) {
    const key = JSON.stringify(position.board)
    if (seen.has(key)) continue
    seen.add(key)
    const before = structuredClone(position)
    const allowed = legalTurns(position)
    for (const level of AI_LEVELS) {
      const { action, timedOut } = choose(position, level, random)
      if (
        !action ||
        timedOut ||
        !allowed.some((a) => isDeepStrictEqual(a, action)) ||
        applyAction(position, action)?.stepsTaken !== 0 ||
        !isDeepStrictEqual(position, before)
      )
        throw Error(JSON.stringify({ level, seed, count, action, timedOut }))
    }
    count++
    if (count % 100 === 0)
      console.log({ players, count, decisions: count * AI_LEVELS.length, ms: Date.now() - start })
    if (count === 1000) break
  }
}
