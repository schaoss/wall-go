import { BOARD_SIZE as n, type GameSnapshot, type PlayerAction } from '@/lib/types'
import { applyAction } from '@/utils/rules'
import type { GameResult } from '@/utils/game'
import { distanceGrid, edges, size, unreachable } from './distances'

export const WIN = 10000

function outcome(result: GameResult) {
  return result.winner === 'R' ? WIN : result.winner === 'B' ? -WIN : 0
}

// Rank siblings on a private copy of the open edges and stone locations.
// Only expanded moves need a full snapshot. The rules engine still generates
// every legal turn, advances play, and decides every terminal result.
export function positionScorer(state: GameSnapshot) {
  const turn = state.turn
  if (state.players.length !== 2 || (turn !== 'R' && turn !== 'B'))
    throw new Error('Duel scoring requires a two-player game')
  const { open, load, distances } = distanceGrid()
  load(state.board)
  const stones = { R: [] as number[], B: [] as number[] }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const c = state.board[y][x]
      if (c.stone === 'R' || c.stone === 'B') stones[c.stone].push(i)
    }
  const red = new Uint8Array(size),
    blue = new Uint8Array(size)

  return (action?: PlayerAction) => {
    const own = stones[turn]
    const pos = action ? action.pos.y * n + action.pos.x : -1
    const from = action?.type === 'move' && action.from ? action.from.y * n + action.from.x : -1
    const index = own.indexOf(from)
    if (action?.type === 'place') own.push(pos)
    if (index !== -1) own[index] = pos
    const dir = action?.followUp?.dir ?? action?.dir
    if (dir) {
      const [bit, offset, opposite] = edges[dir]
      open[pos] &= ~bit
      open[pos + offset] &= ~opposite
    }
    distances(stones.R, red)
    distances(stones.B, blue)
    if (dir) {
      const [bit, offset, opposite] = edges[dir]
      open[pos] |= bit
      open[pos + offset] |= opposite
    }
    if (index !== -1) own[index] = from
    if (action?.type === 'place') own.pop()

    // A square reachable from both colors means play continues. Otherwise
    // consult the game result to include neutral squares and the tiebreak.
    let mobility = 0,
      contested = false
    for (let i = 0; i < size; i++) {
      const a = red[i],
        b = blue[i]
      if (a !== unreachable && b !== unreachable) contested = true
      if (a === 1 && b !== 0) mobility++
      if (b === 1 && a !== 0) mobility--
    }
    if (!contested && action) {
      const result = applyAction(state, action)!.result
      if (result) return outcome(result)
    }
    let score = mobility * 0.35
    for (let i = 0; i < size; i++) {
      const a = red[i],
        b = blue[i]
      if (a === b) continue
      const margin = Math.abs(b - a)
      const weight = a === unreachable || b === unreachable ? 2 : 0.6 + 0.18 * Math.min(4, margin)
      score += Math.sign(b - a) * weight
    }
    return score
  }
}

export function evaluate(s: GameSnapshot) {
  return s.result?.finished ? outcome(s.result) : positionScorer(s)()
}
