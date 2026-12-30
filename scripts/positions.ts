import { AI_LEVELS } from '../src/lib/types'
import { line } from '../src/test/positions'
import { choose } from '../src/ai/search'
import { seeded } from '../src/test/fixtures'
import { applyAction, legalTurns } from '../src/utils/rules'

const random = seeded(1999)
let count = 0
const seen = new Set<string>()
const start = Date.now()
for (let seed = 500; count < 1000; seed++) {
  for (const position of line(seed)) {
    const key = JSON.stringify(position.board)
    if (seen.has(key)) continue
    seen.add(key)
    const allowed = legalTurns(position)
    for (const level of AI_LEVELS) {
      const { action, timedOut } = choose(position, level, random)
      if (
        !action ||
        timedOut ||
        !allowed.some((a) => JSON.stringify(a) === JSON.stringify(action)) ||
        applyAction(position, action)?.stepsTaken !== 0 ||
        JSON.stringify(position.board) !== key
      )
        throw Error(JSON.stringify({ level, seed, count, action, timedOut }))
    }
    count++
    if (count % 100 === 0) console.log({ count, decisions: count * 4, ms: Date.now() - start })
    if (count === 1000) break
  }
}
