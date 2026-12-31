import { create } from 'zustand'
import type { GameSnapshot, HistoryFrame, Player, State } from '@/lib/types'
import { makeInitialState, snapshotFromState } from './gameState'
import { traceAction } from '@/utils/aiTrace'
import { same } from '@/utils/move'
import { applyAction, select } from '@/utils/rules'

const human = (s: GameSnapshot, side: Player | null) =>
  !side || s.turn === side || s.phase === 'finished'

function checkpoint(s: State): HistoryFrame {
  return { ...snapshotFromState(s), aiTrail: s.aiTrail }
}

function history(past: HistoryFrame[], future: HistoryFrame[], side: Player | null) {
  return {
    _history: past,
    _future: future,
    canUndo: past.some((s) => human(s, side)),
    canRedo: future.length > 0,
  }
}

export const useGame = create<State>((set, get) => ({
  ...makeInitialState(),
  ...history([], [], null),
  humanSide: null,
  aiTrail: [],
  turnId: 0,
  resetGame() {
    set((s) => ({
      ...makeInitialState(),
      lastPlay: undefined,
      aiTrail: [],
      ...history([], [], s.humanSide),
      turnId: s.turnId + 1,
    }))
  },
  setHumanSide(humanSide) {
    set({ humanSide })
  },
  setPhase(phase) {
    set((s) => ({ phase, turnId: s.turnId + 1 }))
  },
  undo() {
    const s = get()
    if (!s.canUndo) return
    const past = s._history.slice()
    const future = [checkpoint(s), ...s._future]
    while (past.length && !human(past[past.length - 1], s.humanSide)) future.unshift(past.pop()!)
    // A partial move and its reversal belong to the same human turn.
    // Crossing a wall or placement still cancels obsolete Worker replies.
    if (past.length)
      set({
        ...past.pop()!,
        lastPlay: undefined,
        ...history(past, future, s.humanSide),
        turnId: s.turnId + Number(!s.stepsTaken),
      })
  },
  redo() {
    const s = get()
    if (!s.canRedo) return
    const past = [...s._history, checkpoint(s)]
    const future = s._future.slice()
    while (future.length > 1 && !human(future[0], s.humanSide)) past.push(future.shift()!)
    const next = future.shift()!
    set({
      ...next,
      lastPlay: undefined,
      ...history(past, future, s.humanSide),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
  },
  selectStone(pos) {
    const s = get()
    const selection = select(s, pos)
    if (selection && human(s, s.humanSide))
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
  play(action, expectedTurn) {
    const s = get()
    const auto = expectedTurn !== undefined
    if (auto ? expectedTurn !== s.turnId : !human(s, s.humanSide)) return false
    if (auto && action.type === 'move' && (!action.followUp || !action.from)) return false
    const before = snapshotFromState(s)
    const next = applyAction(before, action)
    if (!next) return false
    // Keep double placements (and Red's first move) together. If the other
    // side is blocked, do not accumulate a whole endgame of computer turns.
    const placements = s.aiTrail.some((turn) => turn.wall) ? [] : s.aiTrail
    set({
      ...next,
      lastPlay: { side: s.turn, action, automatic: auto },
      aiTrail:
        s.humanSide && s.humanSide !== s.turn ? [...placements, traceAction(s.board, action)] : [],
      ...history([...s._history, { ...before, aiTrail: s.aiTrail }], [], s.humanSide),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
    return true
  },
}))
