import { makeInitialState } from '@/store/gameState'
import type { GameSnapshot } from '@/lib/types'

export const placements = [0, 1, 2, 3].map((x) => ({ x, y: 0 }))

export function playing(): GameSnapshot {
  const state = makeInitialState()
  placements.forEach(({ x, y }, i) => {
    state.board[y][x].stone = i === 0 || i === 3 ? 'R' : 'B'
  })
  return { ...state, phase: 'playing', stonesPlaced: { R: 4, B: 4 } }
}

// A single passage between two territories, closed by a right wall at D7.
export function endgame(): GameSnapshot {
  const s = playing()
  for (const row of s.board) for (const cell of row) cell.stone = null
  for (let y = 1; y < 7; y++) s.board[y][4].wallLeft = 'B'
  for (let y = 0; y < 4; y++) {
    s.board[y][3].stone = 'R'
    s.board[y][5].stone = 'B'
  }
  return s
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
