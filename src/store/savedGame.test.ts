import { seatsFor } from '@/store/seats'
import { beforeEach, expect, it } from 'vitest'
import { GameEvents } from '@/lib/analytics'
import { placements } from '@/test/fixtures'
import { legalTurns } from '@/utils/rules'
import { useGame } from './index'
import { decodeGame, encodeGame, replay, SaveSlot, SAVE_KEY, type MatchConfig } from './savedGame'

const local: MatchConfig = { mode: 'pvp', level: 'middle', side: 'B' }
const ai: MatchConfig = { mode: 'ai', level: 'hard', side: 'B' }
const progress = new GameEvents({ mode: 'pvp', level: 'middle', side: 'B' }).snapshot()
const save = (config: MatchConfig = local) =>
  encodeGame(useGame.getState(), config, 19250, true, progress)

beforeEach(() => {
  useGame.setState(useGame.getInitialState(), true)
  localStorage.clear()
})

it('rebuilds a partial move, required wall, available moves and both directions of history', () => {
  const s = useGame.getState()
  placements.forEach(s.placeStone)
  s.selectStone({ x: 0, y: 0 })
  s.moveTo({ x: 0, y: 1 })
  s.moveTo({ x: 1, y: 1 }) // occupied
  s.moveTo({ x: 0, y: 2 })
  s.buildWall({ x: 0, y: 2 }, 'right')
  s.undo()
  s.undo()
  const raw = save()
  expect(raw).not.toMatch(/"board"|"legal"|"turnId"|"aiTrail"/)
  const saved = decodeGame(raw)!
  expect(saved.remainingMs).toBe(19250)
  const { _history, _future, board, legal, selected } = useGame.getState()
  expect(saved.position).toMatchObject({
    _history,
    _future,
    board,
    legal,
    selected,
    stepsTaken: 1,
    canRedo: true,
  })
  expect(saved.position.record[4].action.from).toEqual(placements[0])
  useGame.setState({ ...useGame.getInitialState(), ...saved.position }, true)
  s.redo()
  expect(useGame.getState().stepsTaken).toBe(2)
  s.redo()
  expect(useGame.getState().board[2][1].wallLeft).toBe('R')
  s.undo()
  s.buildWall({ x: 0, y: 2 }, 'bottom')
  const branch = decodeGame(save())!.position
  expect(branch.canRedo).toBe(false)
  expect(branch.record).toHaveLength(7)
  expect(branch.board[2][1].wallLeft).toBeNull()
  expect(branch.board[3][0].wallTop).toBe('R')
})

it('restores a changed selection without playing the undone move', () => {
  const s = useGame.getState()
  placements.forEach(s.placeStone)
  s.selectStone(placements[0])
  s.moveTo({ x: 0, y: 1 })
  s.undo()
  s.selectStone(placements[3])
  const state = decodeGame(save())!.position
  expect(state.selected).toEqual(placements[3])
  expect(state.legal).toEqual(useGame.getState().legal)
  expect(state.canRedo).toBe(true)
  s.redo()
  useGame.setState(decodeGame(save())!.position)
  s.undo()
  expect(useGame.getState().selected).toEqual(placements[3])
})

it('keeps a free selection at the very end of the redo branch', () => {
  const s = useGame.getState()
  placements.forEach(s.placeStone)
  s.selectStone({ x: 1, y: 1 })
  s.undo()
  useGame.setState(decodeGame(save())!.position)
  s.redo()
  expect(useGame.getState().selected).toEqual({ x: 1, y: 1 })
})

it('replays automatic double placements, an in-place wall and a combined AI move exactly', () => {
  const s = useGame.getState()
  s.resetGame(2, seatsFor(ai))
  s.placeStone(placements[0])
  for (const pos of placements.slice(1, 3))
    s.play({ type: 'place', pos }, useGame.getState().turnId)
  expect(decodeGame(save(ai))!.position.aiTrail).toHaveLength(2)
  s.placeStone(placements[3])
  s.selectStone(placements[0])
  s.buildWall(placements[0], 'bottom')
  const action = legalTurns(useGame.getState()).find((a) => a.type === 'move')!
  s.play(action, useGame.getState().turnId)
  const live = useGame.getState()
  const { position, config } = decodeGame(save(ai))!
  expect(config).toEqual(ai)
  expect(position).toMatchObject({
    seats: seatsFor({ mode: 'ai', side: 'B', level: 'hard' }),
    board: live.board,
    aiTrail: live.aiTrail,
    turn: 'R',
  })
  useGame.setState(position)
  s.undo()
  expect(useGame.getState()._history).toHaveLength(4)
  s.redo()
  expect(useGame.getState().board).toEqual(live.board)
})

it('replays a completed game through the last score but never offers it for resume', () => {
  const s = useGame.getState()
  placements.forEach(s.placeStone)
  for (let i = 0; i < 84 && useGame.getState().phase !== 'finished'; i++) {
    const current = useGame.getState()
    const wall = legalTurns(current, true)[0]
    s.play(wall, current.turnId)
    if (useGame.getState().phase !== 'finished')
      expect(decodeGame(save())!.position.board).toEqual(useGame.getState().board)
  }
  const end = useGame.getState()
  expect(end.result?.finished).toBe(true)
  const frames = replay(end.record, local)!
  expect(frames.at(-1)?.result).toEqual(end.result)
  expect(decodeGame(save())).toBeNull()
})

it('replays both steps around a corner and a timeout wall on the moved stone', () => {
  const s = useGame.getState()
  placements.forEach(s.placeStone)
  s.selectStone({ x: 1, y: 1 })
  s.moveTo({ x: 2, y: 1 })
  s.moveTo({ x: 2, y: 2 })
  const partial = decodeGame(save())!.position
  expect(partial.stepsTaken).toBe(2)
  expect(partial.selected).toEqual({ x: 2, y: 2 })
  useGame.setState(partial)
  const turn = useGame.getState()
  turn.play(legalTurns(turn, true)[0], turn.turnId)
  const record = decodeGame(save())!.position.record
  expect(record.slice(-3)).toMatchObject([
    { action: { type: 'move', from: { x: 1, y: 1 }, pos: { x: 2, y: 1 } } },
    { action: { type: 'move', from: { x: 2, y: 1 }, pos: { x: 2, y: 2 } } },
    { automatic: true, action: { type: 'wall', pos: { x: 2, y: 2 } } },
  ])
})

it('rejects bad formats, impossible selections, illegal redo and wrong actors without touching live state', () => {
  const s = useGame.getState()
  s.placeStone(placements[0])
  s.undo()
  const before = useGame.getState()
  const valid = JSON.parse(save())
  expect(decodeGame('invalid')).toBeNull()
  expect(decodeGame(' '.repeat(131073))).toBeNull()
  for (const patch of [
    { version: 2 },
    { rules: 'classic-4p' },
    { cursor: 2 },
    { cursor: 0.5 },
    { remainingMs: 90001 },
    { selections: [placements[0], null] },
    { config: { ...local, level: 'bogus' } },
    { progress: { humanAction: true } },
    { plays: [{ ...valid.plays[0], side: 'B' }] },
    { plays: [{ ...valid.plays[0], action: { type: 'place', pos: { x: 1, y: 1 } } }] },
    { plays: [{ ...valid.plays[0], action: { type: 'move', pos: { x: 0, y: 0 } } }] },
    { plays: [valid.plays[0], valid.plays[0]] },
  ])
    expect(decodeGame(JSON.stringify({ ...valid, ...patch }))).toBeNull()
  expect(useGame.getState()).toBe(before)
})

it('never overwrites a newer game from another tab or removes it on exit', () => {
  const old = new SaveSlot(null)
  expect(old.write('first')).toBe(true)
  const other = new SaveSlot('first')
  expect(other.write('other')).toBe(true)
  expect(old.write('stale')).toBe(false)
  expect(old.write(null)).toBe(false)
  expect(localStorage.getItem(SAVE_KEY)).toBe('other')
})
