import type { PlayerCount } from '@/lib/types'
import { makeInitialState } from '@/store/gameState'
import { applyAction, legalTurns } from '@/utils/rules'
import { seeded } from './fixtures'

export function line(seed: number, count: PlayerCount = 2) {
  const random = seeded(seed)
  const states = [makeInitialState(count)]
  while (true) {
    const last = states[states.length - 1]
    const actions = legalTurns(last)
    const next = applyAction(last, actions[Math.floor(random() * actions.length)])!
    if (next.phase === 'finished') return states
    states.push(next)
  }
}
