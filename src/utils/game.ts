import type { Player, Cell } from '@/lib/types'
import { floodRegions } from './region'

export interface GameResult {
  finished: boolean
  winner?: Player
  tie?: boolean
  score: Record<Player, number>
  largest: Record<Player, number>
  decidedBy?: 'total' | 'largest' | 'draw'
}

export function checkGameEnd(board: Cell[][], players: Player[]): GameResult {
  const score = { R: 0, B: 0 }
  const largest = { R: 0, B: 0 }
  let contested = false
  for (const {
    cells,
    borderingCounts: { R, B },
  } of floodRegions(board)) {
    if (R && B) contested = true
    else if (R || B) {
      const owner = R ? 'R' : 'B'
      score[owner] += cells.length
      largest[owner] = Math.max(largest[owner], cells.length)
    }
  }
  if (contested || score.R + score.B === 0) return { finished: false, score, largest }
  const [a, b] = players
  const diff = score[a] - score[b] || largest[a] - largest[b]
  if (!diff) return { finished: true, score, largest, tie: true, decidedBy: 'draw' }
  return {
    finished: true,
    score,
    largest,
    winner: diff > 0 ? a : b,
    decidedBy: score[a] === score[b] ? 'largest' : 'total',
  }
}
