import { create } from 'zustand'
import type { GameSnapshot, HistoryFrame, Seats, RecordedPlay, State } from '@/lib/types'
import { makeInitialState, snapshotFromState } from './gameState'
import { traceAction } from '@/utils/aiTrace'
import { same } from '@/utils/move'
import { applyAction, select } from '@/utils/rules'
import { validPlay } from './validation'
import { aiLevel, seatsFor } from './seats'

const human = (s: GameSnapshot, seats: Seats) => !aiLevel(seats, s.turn) || s.phase === 'finished'

function checkpoint(s: State): HistoryFrame {
  return { ...snapshotFromState(s), aiTrail: s.aiTrail }
}

export function history(past: HistoryFrame[], future: HistoryFrame[], seats: Seats) {
  return {
    _history: past,
    _future: future,
    canUndo: past.some((s) => human(s, seats)),
    canRedo: future.length > 0,
  }
}

// Use the same transition for live turns and replay, including consecutive AI placements.
export function advanceFrame(frame: HistoryFrame, play: RecordedPlay, seats: Seats) {
  const next = applyAction(frame, play.action)
  if (!next) return null
  if (play.automatic && next.stepsTaken) return null
  const computer = aiLevel(seats, frame.turn)
  const trace = computer && traceAction(frame.board, play.action)
  return {
    ...next,
    aiTrail: trace ? [...frame.aiTrail, { ...trace, side: frame.turn }] : [],
  }
}

export const useGame = create<State>((set, get) => ({
  ...makeInitialState(),
  record: [],
  ...history([], [], []),
  seats: seatsFor({ mode: 'pvp', level: 'middle', side: 'B' }),
  aiTrail: [],
  turnId: 0,
  resetGame(count = 2, seats = seatsFor({ mode: 'pvp', level: 'middle', side: 'B', count })) {
    set((s) => ({
      ...makeInitialState(count),
      seats,
      record: [],
      lastPlay: undefined,
      aiTrail: [],
      ...history([], [], seats),
      turnId: s.turnId + 1,
    }))
  },
  setPhase(phase) {
    set((s) => ({ phase, turnId: s.turnId + 1 }))
  },
  undo() {
    const s = get()
    if (!s.canUndo) return
    const past = s._history.slice()
    const future = [checkpoint(s), ...s._future]
    while (past.length && !human(past[past.length - 1], s.seats)) future.unshift(past.pop()!)
    // A partial move and its reversal belong to the same human turn.
    // Crossing a wall or placement still cancels obsolete Worker replies.
    if (past.length)
      set({
        ...past.pop()!,
        lastPlay: undefined,
        ...history(past, future, s.seats),
        turnId: s.turnId + Number(!s.stepsTaken),
      })
  },
  redo() {
    const s = get()
    if (!s.canRedo) return
    const past = [...s._history, checkpoint(s)]
    const future = s._future.slice()
    while (future.length > 1 && !human(future[0], s.seats)) past.push(future.shift()!)
    const next = future.shift()!
    set({
      ...next,
      lastPlay: undefined,
      ...history(past, future, s.seats),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
  },
  selectStone(pos) {
    const s = get()
    const selection = select(s, pos)
    if (selection && human(s, s.seats))
      set(same(s.selected, pos) ? { selected: undefined, legal: new Set<string>() } : selection)
  },
  placeStone(pos) {
    get().play({ type: 'place', pos })
  },
  moveTo(pos) {
    get().play({ type: 'move', pos })
  },
  buildWall(pos, dir) {
    const s = get()
    if (s.selected?.x === pos.x && s.selected.y === pos.y) s.play({ type: 'wall', pos, dir })
  },
  play(action, expectedTurn, fallback = false) {
    const s = get()
    const auto = expectedTurn !== undefined
    if (auto ? expectedTurn !== s.turnId : !human(s, s.seats)) return false
    const before = checkpoint(s)
    const mixed = s.players.length > 2 && s.seats.some((seat) => seat.controller === 'ai')
    const source = !auto ? 'manual' : human(s, s.seats) ? 'timeout' : fallback ? 'fallback' : 'ai'
    const play: RecordedPlay = {
      ...(mixed && { source }),
      side: s.turn,
      automatic: auto,
      action: action.type === 'move' ? { ...action, from: action.from ?? s.selected } : action,
    }
    if (!validPlay(before, play, s.seats)) return false
    const next = advanceFrame(before, play, s.seats)
    if (!next) return false
    set({
      ...next,
      lastPlay: play,
      record: [...s.record.slice(0, s._history.length), play],
      ...history([...s._history, before], [], s.seats),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
    return true
  },
}))
