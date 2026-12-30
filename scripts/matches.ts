import { choose } from '../src/ai/search'
import { makeInitialState } from '../src/store/gameState'
import { applyAction } from '../src/utils/rules'
import { seeded } from '../src/test/fixtures'

const levels = ['practice', 'easy', 'middle', 'hard'] as const
const games = Number(process.argv[2] ?? 100)
if (!Number.isInteger(games) || games <= 0 || games % 2) throw Error('Use an even number of games')
for (let i = 1; i < levels.length; i++) {
  if (process.argv[3] && levels[i] !== process.argv[3]) continue
  const weak = levels[i - 1],
    strong = levels[i]
  let wins = 0,
    draws = 0,
    turns = 0,
    timeouts = 0
  const start = Date.now()
  for (let game = 0; game < games; game++) {
    const strongSide = game % 2 ? 'B' : 'R'
    const random = seeded(31000 + Math.floor(game / 2))
    let state = makeInitialState()
    for (let step = 0; state.phase !== 'finished'; step++) {
      if (step >= 88) throw Error('Game failed to terminate')
      const { action, timedOut } = choose(state, state.turn === strongSide ? strong : weak, random)
      const next = action && applyAction(state, action)
      if (!next || next.stepsTaken) throw Error('Illegal action')
      if (timedOut) timeouts++
      state = next
      turns++
    }
    if (state.result?.winner === strongSide) wins++
    if (state.result?.tie) draws++
    if ((game + 1) % 10 === 0 || game + 1 === games)
      console.log(
        JSON.stringify({
          strong,
          weak,
          games: game + 1,
          wins,
          draws,
          score: (wins + draws / 2) / (game + 1),
          turns,
          timeouts,
          ms: Date.now() - start,
        }),
      )
  }
  if ((wins + draws / 2) / games < 0.6 || timeouts) process.exitCode = 1
}
