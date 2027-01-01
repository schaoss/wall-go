import type { Pos, Cell } from '@/lib/types'
import { DIRS, isWallBetween } from './wall'

export function adjacentBreaks(board: Cell[][], from: Pos) {
  const targets: Pos[] = []
  for (const [dx, dy] of DIRS) {
    const pos = { x: from.x + dx, y: from.y + dy }
    if (board[pos.y]?.[pos.x]?.stone === null && isWallBetween(board, from, pos)) targets.push(pos)
  }
  return targets
}

// Breadth-first order records the shortest legal path, including a turn.
export function destinations(board: Cell[][], from: Pos, maxSteps = 2) {
  const queue = [{ pos: from, steps: 0 }]
  const seen = new Set([from.y * board.length + from.x])
  for (let i = 0; i < queue.length; i++) {
    const { pos, steps } = queue[i]
    if (steps >= maxSteps) break
    for (const [dx, dy] of DIRS) {
      const x = pos.x + dx,
        y = pos.y + dy
      const id = y * board.length + x
      if (board[y]?.[x]?.stone !== null || seen.has(id) || isWallBetween(board, pos, { x, y }))
        continue
      seen.add(id)
      queue.push({ pos: { x, y }, steps: steps + 1 })
    }
  }
  return queue.slice(1)
}

export function isLegalMove(from: Pos, to: Pos, board: Cell[][], maxSteps = 2) {
  return destinations(board, from, maxSteps).some(({ pos }) => same(pos, to))
}

export function same(a: Pos | undefined, b: Pos | undefined) {
  return !!a && !!b && a.x === b.x && a.y === b.y
}
