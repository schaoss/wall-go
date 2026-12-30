import { makeInitialState } from '@/store/gameState'
import { applyAction, legalTurns } from '@/utils/rules'
import { seeded } from './fixtures'

export function line(seed: number) {
  const random = seeded(seed)
  const states = [makeInitialState()]
  while (true) {
    const last = states[states.length - 1]
    const actions = legalTurns(last)
    const next = applyAction(last, actions[Math.floor(random() * actions.length)])!
    if (next.phase === 'finished') return states
    states.push(next)
  }
}
