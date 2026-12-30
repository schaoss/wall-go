import { create } from 'zustand'
import type { GameSnapshot, Player, State } from '@/lib/types'
import { makeInitialState, snapshotFromState } from './gameState'
import { applyAction, select } from '@/utils/rules'

const human = (s: GameSnapshot, side: Player | null) =>
  !side || s.turn === side || s.phase === 'finished'

function history(past: GameSnapshot[], future: GameSnapshot[], side: Player | null) {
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
  turnId: 0,
  resetGame() {
    set((s) => ({ ...makeInitialState(), ...history([], [], s.humanSide), turnId: s.turnId + 1 }))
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
    const future = [snapshotFromState(s), ...s._future]
    while (past.length && !human(past[past.length - 1], s.humanSide)) future.unshift(past.pop()!)
    // A partial move and its reversal belong to the same human turn.
    // Crossing a wall or placement still cancels obsolete Worker replies.
    if (past.length)
      set({
        ...past.pop()!,
        ...history(past, future, s.humanSide),
        turnId: s.turnId + Number(!s.stepsTaken),
      })
  },
  redo() {
    const s = get()
    if (!s.canRedo) return
    const past = [...s._history, snapshotFromState(s)]
    const future = s._future.slice()
    while (future.length > 1 && !human(future[0], s.humanSide)) past.push(future.shift()!)
    const next = future.shift()!
    set({
      ...next,
      ...history(past, future, s.humanSide),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
  },
  selectStone(pos) {
    const s = get()
    const selection = select(s, pos)
    if (selection && human(s, s.humanSide)) set(selection)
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
    set({
      ...next,
      ...history([...s._history, before], [], s.humanSide),
      turnId: s.turnId + Number(!next.stepsTaken),
    })
    return true
  },
}))
