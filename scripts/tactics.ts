import { choose } from '../src/ai/search'
import { seeded } from '../src/test/fixtures'
import { line } from '../src/test/positions'
import { canForceWin, concedes } from '../src/test/tactics'
import { applyAction, legalTurns } from '../src/utils/rules'

// Use the rules directly to verify each defense, independently of the beam
// and the AI's fast evaluation. Keep these longer sweeps out of unit tests.
let candidates = 0,
  forced = 0
for (let seed = 1; seed <= 250; seed++) {
  for (const s of line(seed).slice(-8)) {
    if (legalTurns(s).length > 44 || canForceWin(s, s.turn, 1)) continue
    candidates++
    if (!canForceWin(s, s.turn, 3)) continue
    const reply = choose(s, 'hard', seeded(7))
    if (!reply.action || reply.timedOut || !canForceWin(applyAction(s, reply.action)!, s.turn, 2))
      throw Error(JSON.stringify({ seed, players: 2, turn: s.turn, reply }))
    forced++
  }
}
if (!forced) throw Error('No forced wins tested')
console.log({ players: 2, candidates, forced })

for (const players of [3, 4] as const) {
  let candidates = 0,
    defenses = 0
  for (let seed = 1; seed <= 80; seed++) {
    for (const s of line(seed, players).slice(-5)) {
      const actions = legalTurns(s)
      if (actions.some((a) => applyAction(s, a)?.result?.winner === s.turn)) continue
      candidates++
      const bad = actions.map((a) => concedes(s, a))
      if (bad.every(Boolean) || !bad.some(Boolean)) continue
      for (const level of ['middle', 'hard'] as const) {
        const reply = choose(s, level, seeded(1))
        if (!reply.action || reply.timedOut || concedes(s, reply.action))
          throw Error(JSON.stringify({ seed, players, level, turn: s.turn, reply }))
      }
      defenses++
    }
  }
  if (!defenses) throw Error('No defenses tested')
  console.log({ players, candidates, defenses })
}
