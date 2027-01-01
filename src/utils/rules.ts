import type { Cell, GameSnapshot, PlayerAction, Pos } from '@/lib/types'
import { advanceTurn, placingTurnIndex } from '@/store/actions'
import { checkGameEnd } from './game'
import { adjacentBreaks, destinations, same } from './move'
import { canBreak } from './player'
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

export function breakDestinations(s: GameSnapshot, from: Pos): Pos[] {
  if (
    s.phase !== 'playing' ||
    s.stepsTaken >= 2 ||
    !canBreak(s.players, s.breaksUsed, s.turn) ||
    s.board[from.y]?.[from.x]?.stone !== s.turn ||
    (s.stepsTaken && !same(s.selected, from))
  )
    return []
  return adjacentBreaks(s.board, from)
}

function removeWall(board: Cell[][], from: Pos, to: Pos) {
  const edge = { x: Math.max(from.x, to.x), y: Math.max(from.y, to.y) }
  return update(board, edge, from.x === to.x ? { wallTop: null } : { wallLeft: null })
}

export function select(state: GameSnapshot, pos: Pos) {
  const { board, turn, phase, stepsTaken } = state
  if (
    phase !== 'playing' ||
    stepsTaken ||
    board[pos.y]?.[pos.x]?.stone !== turn ||
    (!getLegalWallActions(board, pos.x, pos.y).length && !breakDestinations(state, pos).length)
  )
    return null
  return { selected: pos, legal: available(board, pos, 0) }
}

// Complete actions include the mandatory wall. Partial moves are only exposed
// to local input. At timeout a moved piece must finish on its current square.
export function legalTurns(s: GameSnapshot, timeout = false): PlayerAction[] {
  const actions: PlayerAction[] = []
  if (s.phase !== 'placing' && s.phase !== 'playing') return actions
  const breakActions: PlayerAction[] = timeout ? [] : actions
  const mayBreak = canBreak(s.players, s.breaksUsed, s.turn)
  s.board.forEach((row, y) =>
    row.forEach(({ stone }, x) => {
      const from = { x, y }
      if (s.phase === 'placing') {
        if (!stone) actions.push({ type: 'place', pos: from })
        return
      }
      if (stone !== s.turn || (s.stepsTaken && !same(s.selected, from))) return
      actions.push(...getLegalWallActions(s.board, x, y))
      if (mayBreak) {
        for (const pos of breakDestinations(s, from)) {
          const opened = removeWall(s.board, from, pos)
          for (const followUp of getLegalWallActions(opened, pos.x, pos.y)) {
            breakActions.push({ type: 'move', from, pos, breakWall: true, followUp })
          }
        }
      }
      if (timeout) return
      for (const { pos } of destinations(s.board, from, 2 - s.stepsTaken)) {
        for (const followUp of getLegalWallActions(s.board, pos.x, pos.y)) {
          actions.push({ type: 'move', from, pos, followUp })
        }
      }
    }),
  )
  // Never spend a player's break on timeout if any stationary wall is possible.
  return actions.length ? actions : breakActions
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
  if (a.breakWall !== undefined && (a.type !== 'move' || a.breakWall !== true)) return null
  if (!pos || !Number.isInteger(pos.x) || !Number.isInteger(pos.y) || !board[pos.y]?.[pos.x])
    return null
  const { x, y } = pos
  if (a.type === 'place') {
    const placed = s.stonesPlaced[turn] ?? 0
    if (phase !== 'placing' || board[y][x].stone || followUp || placed >= s.stonesLimit) return null
    const stonesPlaced = { ...s.stonesPlaced, [turn]: placed + 1 }
    const done = players.every((p) => stonesPlaced[p] === s.stonesLimit)
    const total = players.reduce((sum, p) => sum + (stonesPlaced[p] ?? 0), 0)
    const index = placingTurnIndex(total, players.length)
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
    let path = board
    let steps = stepsTaken
    if (a.breakWall) {
      if (!breakDestinations(s, from).some((target) => same(target, pos))) return null
      path = removeWall(board, from, pos)
      steps++
    } else {
      const move = destinations(board, from, 2 - stepsTaken).find((d) => same(d.pos, pos))
      if (!move) return null
      steps += move.steps
    }
    const moved = update(update(path, from, { stone: null }), pos, { stone: turn })
    const next = {
      ...s,
      board: moved,
      breaksUsed: a.breakWall ? [...s.breaksUsed, turn] : s.breaksUsed,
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
    : { ...next, ...advanceTurn(walled, turn, players, s.breaksUsed) }
}
