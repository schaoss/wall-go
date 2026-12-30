import { choose } from '../src/ai/search'
import { AI_LEVELS } from '../src/lib/types'
import { makeInitialState } from '../src/store/gameState'
import { applyAction, legalTurns } from '../src/utils/rules'
import { seeded } from '../src/test/fixtures'

// Medium and Hard are deterministic. Give both sides the same seeded
// setup, then swap colors, so each pair tests a different starting position.
function opening(seed: number) {
  let state = makeInitialState()
  // Space out consecutive seeds so the LCG does not place the first stone on the same square.
  const random = seeded(Math.imul(seed, 0x9e3779b1))
  while (state.phase === 'placing') {
    const actions = legalTurns(state)
    state = applyAction(state, actions[Math.floor(random() * actions.length)])!
  }
  return state
}

const games = Number(process.argv[2] ?? 100)
const filter = process.argv[3]
const offset = Number(process.argv[4] ?? 0)
if (!Number.isInteger(games) || games <= 0 || games % 2) throw Error('Use an even number of games')
if (!Number.isInteger(offset) || offset < 0) throw Error('Use a non-negative opening offset')
if (filter && !AI_LEVELS.slice(1).some((level) => level === filter))
  throw Error('Select easy, middle or hard')

for (let i = 1; i < AI_LEVELS.length; i++) {
  if (filter && AI_LEVELS[i] !== filter) continue
  const weak = AI_LEVELS[i - 1],
    strong = AI_LEVELS[i]
  let wins = 0,
    draws = 0,
    turns = 0,
    timeouts = 0,
    redWins = 0,
    blueWins = 0
  const start = Date.now()
  const unique = new Set<string>()
  for (let game = 0; game < games; game++) {
    const strongSide = game % 2 ? 'B' : 'R'
    const seed = 31000 + offset + Math.floor(game / 2)
    const random = seeded(seed + 10000)
    let state = opening(seed)
    unique.add(JSON.stringify(state.board))
    for (let step = 0; state.phase !== 'finished'; step++) {
      if (step >= 84) throw Error('Game failed to terminate')
      const { action, timedOut } = choose(state, state.turn === strongSide ? strong : weak, random)
      const next = action && applyAction(state, action)
      if (!next || next.stepsTaken) throw Error('Illegal action')
      if (timedOut) timeouts++
      state = next
      turns++
    }
    if (state.result?.winner === strongSide) {
      wins++
      if (strongSide === 'R') redWins++
      else blueWins++
    }
    if (state.result?.tie) draws++
    if ((game + 1) % 10 === 0 || game + 1 === games)
      console.log(
        JSON.stringify({
          strong,
          weak,
          offset,
          openings: unique.size,
          games: game + 1,
          wins,
          redWins,
          blueWins,
          draws,
          score: (wins + draws / 2) / (game + 1),
          turns,
          timeouts,
          ms: Date.now() - start,
        }),
      )
  }
  if ((wins + draws / 2) / games < 0.6 || timeouts || unique.size !== games / 2)
    process.exitCode = 1
}
