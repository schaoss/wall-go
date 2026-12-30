import type { Cell, GameSnapshot, PlayerAction, Pos } from '@/lib/types'
import { advanceTurn, placingTurnIndex } from '@/store/actions'
import { checkGameEnd } from './game'
import { destinations, same } from './move'
import { getPosKey } from './region'
import { getLegalWallActions } from './wall'

function update(board: Cell[][], { x, y }: Pos, patch: Partial<Cell>) {
  const next = board.slice()
  next[y] = board[y].slice()
  next[y][x] = { ...board[y][x], ...patch }
  return next
}

function available(board: Cell[][], pos: Pos, steps: number) {
  return new Set(destinations(board, pos, 2 - steps).map((d) => getPosKey(d.pos)))
}

export function select(state: GameSnapshot, pos: Pos) {
  const { board, turn, phase, stepsTaken } = state
  if (
    phase !== 'playing' ||
    stepsTaken ||
    board[pos.y]?.[pos.x]?.stone !== turn ||
    !getLegalWallActions(board, pos.x, pos.y).length
  )
    return null
  return { selected: pos, legal: available(board, pos, 0) }
}

// Complete actions include the mandatory wall. Partial moves are only exposed
// to local input. At timeout a moved piece must finish on its current square.
export function legalTurns(s: GameSnapshot, timeout = false): PlayerAction[] {
  const actions: PlayerAction[] = []
  if (s.phase !== 'placing' && s.phase !== 'playing') return actions
  s.board.forEach((row, y) =>
    row.forEach(({ stone }, x) => {
      const from = { x, y }
      if (s.phase === 'placing') {
        if (!stone) actions.push({ type: 'place', pos: from })
        return
      }
      if (stone !== s.turn || (s.stepsTaken && !same(s.selected, from))) return
      actions.push(...getLegalWallActions(s.board, x, y))
      if (timeout) return
      for (const { pos } of destinations(s.board, from, 2 - s.stepsTaken)) {
        for (const followUp of getLegalWallActions(s.board, pos.x, pos.y)) {
          actions.push({ type: 'move', from, pos, followUp })
        }
      }
    }),
  )
  return actions
}

export function fallback(s: GameSnapshot, random = Math.random) {
  const choices = legalTurns(s, true)
  return choices[Math.floor(random() * choices.length)]
}

const cleared = () => ({
  selected: undefined,
  stepsTaken: 0,
  legal: new Set<string>(),
  skipReason: undefined,
  result: undefined,
})

export function applyAction(s: GameSnapshot, a: PlayerAction): GameSnapshot | null {
  const { board, turn, players, phase, selected, stepsTaken } = s
  const { pos, dir, followUp } = a
  if (!pos || !Number.isInteger(pos.x) || !Number.isInteger(pos.y) || !board[pos.y]?.[pos.x])
    return null
  const { x, y } = pos
  if (a.type === 'place') {
    if (
      phase !== 'placing' ||
      board[y][x].stone ||
      followUp ||
      s.stonesPlaced[turn] >= s.stonesLimit
    )
      return null
    const stonesPlaced = { ...s.stonesPlaced, [turn]: s.stonesPlaced[turn] + 1 }
    const done = players.every((p) => stonesPlaced[p] === s.stonesLimit)
    const index = placingTurnIndex(stonesPlaced.R + stonesPlaced.B, players.length)
    return {
      ...s,
      ...cleared(),
      board: update(board, pos, { stone: turn }),
      stonesPlaced,
      turn: done ? players[0] : players[index],
      phase: done ? 'playing' : 'placing',
    }
  }
  if (phase !== 'playing') return null
  if (a.type === 'move') {
    const from = a.from ?? selected
    if (!from || board[from.y]?.[from.x]?.stone !== turn || (stepsTaken && !same(selected, from)))
      return null
    const move = destinations(board, from, 2 - stepsTaken).find((d) => same(d.pos, pos))
    if (!move) return null
    const moved = update(update(board, from, { stone: null }), pos, { stone: turn })
    const steps = stepsTaken + move.steps
    const next = {
      ...s,
      board: moved,
      selected: pos,
      stepsTaken: steps,
      legal: followUp ? new Set<string>() : available(moved, pos, steps),
    }
    if (!followUp) return next
    return followUp.type === 'wall' && same(followUp.pos, pos) ? applyAction(next, followUp) : null
  }
  if (
    a.type !== 'wall' ||
    !dir ||
    followUp ||
    board[y][x].stone !== turn ||
    (stepsTaken && !same(selected, pos)) ||
    !getLegalWallActions(board, x, y).some((w) => w.dir === dir)
  )
    return null
  const target = { x: x + Number(dir === 'right'), y: y + Number(dir === 'bottom') }
  const walled = update(
    board,
    target,
    dir === 'top' || dir === 'bottom' ? { wallTop: turn } : { wallLeft: turn },
  )
  const result = checkGameEnd(walled, players)
  const next = { ...s, ...cleared(), board: walled }
  return result.finished
    ? { ...next, phase: 'finished', result }
    : { ...next, ...advanceTurn(walled, turn, players) }
}
