import { choose } from '../src/ai/search'
import { AI_LEVELS, budgets, type AiLevel, type Player } from '../src/lib/types'
import { makeInitialState } from '../src/store/gameState'
import { seeded } from '../src/test/fixtures'
import { applyAction, legalTurns } from '../src/utils/rules'
import type { GameResult } from '../src/utils/game'

// Swap the tested levels on exactly the same opening. Other seats keep
// their level, color and independent random stream in both games.
function opening(count: 3 | 4, seed: number) {
  const random = seeded(Math.imul(seed, 0x9e3779b1))
  let s = makeInitialState(count)
  while (s.phase === 'placing') {
    const moves = legalTurns(s)
    s = applyAction(s, moves[Math.floor(random() * moves.length)])!
  }
  return s
}

function compare(result: GameResult, a: Player, b: Player) {
  return result.score[a]! - result.score[b]! || result.largest[a]! - result.largest[b]!
}

const pairs = Number(process.argv[2] ?? 12)
if (!Number.isSafeInteger(pairs) || pairs < 1) throw Error('Expected a positive number of pairs')
const filter = process.argv[3]
if (filter && !AI_LEVELS.slice(1).some((l) => l === filter))
  throw Error('Expected easy, middle or hard')
for (const count of [3, 4] as const) {
  for (let i = 1; i < AI_LEVELS.length; i++) {
    const stronger = AI_LEVELS[i],
      weaker = AI_LEVELS[i - 1]
    if (filter && filter !== stronger) continue
    let wins = 0,
      losses = 0,
      draws = 0,
      otherWins = 0,
      points = 0,
      turns = 0
    const timings: number[] = []
    for (let pair = 0; pair < pairs; pair++) {
      const seed = 41000 + pair
      const start = opening(count, seed)
      const first = pair % count,
        second = (first + 1 + (Math.floor(pair / count) % (count - 1))) % count
      for (const [a, b] of [
        [first, second],
        [second, first],
      ]) {
        const levels: AiLevel[] = start.players.map((_, j) =>
          j === a ? stronger : j === b ? weaker : 'easy',
        )
        const random = start.players.map((_, j) => seeded(seed * 10 + j))
        let s = start
        for (let step = 0; !s.result; step++) {
          if (step >= 84 + count) throw Error('Unfinished game')
          const seat = s.players.indexOf(s.turn)
          const level = levels[seat]
          const now = performance.now()
          const reply = choose(s, level, random[seat])
          const ms = performance.now() - now
          if (seat === a) timings.push(ms)
          const next = reply.action && applyAction(s, reply.action)
          if (!next || next.stepsTaken || reply.timedOut || ms >= budgets[level]) {
            throw Error(JSON.stringify({ seed, count, level, step, ms, reply }))
          }
          s = next
          turns++
        }
        const { winner } = s.result
        if (!winner) draws++
        else if (winner === s.players[a]) wins++
        else if (winner === s.players[b]) losses++
        else otherWins++
        const delta = compare(s.result, s.players[a], s.players[b])
        points += delta > 0 ? 1 : delta === 0 ? 0.5 : 0
      }
    }
    timings.sort((a, b) => a - b)
    const p95 = timings[Math.ceil(timings.length * 0.95) - 1]
    console.log(
      JSON.stringify({
        count,
        stronger,
        weaker,
        games: 2 * pairs,
        turns,
        wins,
        losses,
        draws,
        otherWins,
        pairScore: points / (2 * pairs),
        p95Ms: +p95.toFixed(2),
      }),
    )
  }
}
