import type { Player, Cell, PlayerCounts } from '@/lib/types'
import { emptyCounts } from './player'
import { floodRegions } from './region'

export interface GameResult {
  finished: boolean
  winner?: Player
  tie?: boolean
  score: PlayerCounts
  largest: PlayerCounts
  decidedBy?: 'total' | 'largest' | 'draw'
}

export function checkGameEnd(board: Cell[][], players: readonly Player[]): GameResult {
  const score = emptyCounts(players)
  const largest = emptyCounts(players)
  let contested = false
  let claimed = false
  for (const region of floodRegions(board)) {
    if (region.contested) contested = true
    const { owner, cells } = region
    if (!owner) continue
    claimed = true
    score[owner] = (score[owner] ?? 0) + cells.length
    largest[owner] = Math.max(largest[owner] ?? 0, cells.length)
  }
  if (contested || !claimed) return { finished: false, score, largest }
  const [a, b] = [...players].sort(
    (a, b) => (score[b] ?? 0) - (score[a] ?? 0) || (largest[b] ?? 0) - (largest[a] ?? 0),
  )
  if (score[a] === score[b] && largest[a] === largest[b])
    return { finished: true, score, largest, tie: true, decidedBy: 'draw' }
  return {
    finished: true,
    score,
    largest,
    winner: a,
    decidedBy: score[a] === score[b] ? 'largest' : 'total',
  }
}
