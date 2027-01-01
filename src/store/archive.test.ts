import { seatsFor } from '@/store/seats'
import { beforeEach, expect, it, vi } from 'vitest'
import { GameEvents } from '@/lib/analytics'
import { ALL_PLAYERS } from '@/lib/types'
import { legalTurns } from '@/utils/rules'
import { useGame } from './index'
import { decodeGame, encodeGame, SAVE_KEY, type MatchConfig } from './savedGame'
import {
  addArchived,
  clearArchive,
  HISTORY_KEY,
  readArchive,
  removeArchived,
  reviewFrames,
} from './archive'

const local = { mode: 'pvp', level: 'middle', side: 'B' } as const satisfies MatchConfig
const progress = new GameEvents({ mode: 'pvp', level: 'middle', side: 'B' }).snapshot()
const game = useGame.getState
const save = (config: MatchConfig) => encodeGame(game(), config, 30000, true, progress)

beforeEach(() => {
  useGame.setState(useGame.getInitialState(), true)
  localStorage.clear()
})

it('loads a Phase 1 AI position without rewriting its header', () => {
  const config = { mode: 'ai', level: 'middle', side: 'B' }
  const raw = JSON.stringify({
    version: 1,
    rules: 'classic-2p-v1',
    config,
    plays: [{ side: 'R', automatic: false, action: { type: 'place', pos: { x: 0, y: 0 } } }],
    cursor: 1,
    selections: [null, null],
    remainingMs: 90000,
    progress,
  })
  const saved = decodeGame(raw)!
  expect(saved.position.turn).toBe('B')
  expect(saved.position.seats).toEqual(seatsFor({ mode: 'ai', level: 'middle', side: 'B' }))
  useGame.setState(saved.position)
  expect(JSON.parse(save(saved.config))).toEqual({ ...JSON.parse(raw), remainingMs: 30000 })
})

function started(count: 3 | 4) {
  game().resetGame(count)
  const config = { ...local, count }
  const squares = [
    [0, 0],
    [6, 0],
    [6, 6],
    [0, 6],
    [4, 4],
    [4, 1],
    [2, 2],
    [0, 5],
  ]
  for (const [x, y] of squares.slice(0, count * 2)) game().placeStone({ x, y })
  const dirs = ['right', 'left', 'top', 'right'] as const
  squares.slice(0, count).forEach(([x, y], i) => {
    expect(game().play({ type: 'wall', pos: { x, y }, dir: dirs[i] })).toBe(true)
  })
  game().selectStone({ x: 0, y: 0 })
  expect(game().play({ type: 'move', pos: { x: 1, y: 0 }, breakWall: true })).toBe(true)
  return config
}

function finish(count: 3 | 4) {
  const config = started(count)
  game().moveTo({ x: 2, y: 0 })
  game().buildWall({ x: 2, y: 0 }, 'bottom')
  for (let i = 0; i < 90 && game().phase !== 'finished'; i++) {
    const s = game()
    expect(s.play(legalTurns(s, true)[0], s.turnId)).toBe(true)
  }
  expect(game().result?.finished).toBe(true)
  return { id: 'test', finishedAt: 123, config, plays: game().record, result: game().result! }
}

for (const count of [3, 4] as const) {
  it(`restores a ${count}-seat wall break and validates redo and seat order`, () => {
    const config = started(count)
    game().undo()
    const raw = save(config)
    const data = JSON.parse(raw)
    expect(data.rules).toBe('local-' + count + 'p-v1')
    expect(data.seats).toEqual(
      ALL_PLAYERS.slice(0, count).map((side) => ({ side, controller: 'human' })),
    )
    expect(data).not.toHaveProperty('config')
    for (const seats of [
      data.seats.slice(1),
      [...data.seats].reverse(),
      data.seats.map(() => data.seats[0]),
      [{ side: 'R', controller: 'ai' }, ...data.seats.slice(1)],
    ])
      expect(decodeGame(JSON.stringify({ ...data, seats }))).toBeNull()
    const last = data.plays.at(-1)
    last.automatic = true
    last.action.followUp = { type: 'wall', dir: 'bottom', pos: last.action.pos }
    expect(decodeGame(JSON.stringify(data))).toBeNull()
    last.automatic = false
    delete last.action.followUp
    delete last.action.breakWall
    expect(decodeGame(JSON.stringify(data))).toBeNull()
    useGame.setState(decodeGame(raw)!.position)
    expect(game().breaksUsed).toEqual([])
    expect(game().board[0][1].wallLeft).toBe('R')
    game().redo()
    const saved = decodeGame(save(config))!
    expect(saved.position.breaksUsed).toEqual(['R'])
    expect(saved.position.board[0][1].wallLeft).toBeNull()
    expect(saved.position.stepsTaken).toBe(1)
    expect(saved.position.selected).toEqual({ x: 1, y: 0 })
  })

  it(`recomputes a ${count}-seat result and groups a break, step and wall as one turn`, () => {
    const match = finish(count)
    expect(addArchived(match)).toBe(true)
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY)!)
    expect(stored[0]).not.toHaveProperty('result')
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        null,
        { ...stored[0], id: 'incomplete', plays: [] },
        { ...stored[0], result: { winner: 'wrong' } },
      ]),
    )
    const history = readArchive()
    expect(history).toEqual([match])
    const frames = reviewFrames(history[0])
    expect(frames[0].plays).toEqual([])
    expect(frames[3 * count + 1].plays.map((p) => p.action.type)).toEqual(['move', 'move', 'wall'])
    expect(frames.at(-1)?.position.result).toEqual(game().result)
    expect(frames.at(-1)?.position.board).toEqual(game().board)
  })
}

it('accepts a forced timeout break with its landing wall', () => {
  game().resetGame(3)
  for (const [x, y] of [
    [0, 0],
    [0, 1],
    [6, 5],
    [5, 5],
    [2, 2],
    [6, 6],
  ])
    game().placeStone({ x, y })
  for (const [x, y, dir] of [
    [0, 0, 'right'],
    [0, 1, 'top'],
    [6, 5, 'bottom'],
    [6, 6, 'left'],
    [2, 2, 'left'],
    [5, 5, 'top'],
  ] as const)
    expect(game().play({ type: 'wall', pos: { x, y }, dir })).toBe(true)
  const action = legalTurns(game(), true)[0]
  expect(action.breakWall).toBe(true)
  expect(game().play(action, game().turnId)).toBe(true)
  const position = decodeGame(save({ ...local, count: 3 }))!.position
  expect(position.breaksUsed).toEqual(['R'])
  expect(position.board).toEqual(game().board)
  expect(position.turn).toBe('B')
})

it('retains the newest fifty completed records independently of the active save', () => {
  const match = finish(3)
  localStorage.setItem(SAVE_KEY, 'active')
  for (let i = 0; i < 51; i++) expect(addArchived({ ...match, id: String(i) })).toBe(true)
  const games = readArchive()
  expect(games).toHaveLength(50)
  expect(games[0].id).toBe('50')
  expect(games.at(-1)?.id).toBe('1')
  expect(removeArchived('50')).toBe(true)
  expect(readArchive()).toHaveLength(49)
  expect(clearArchive()).toBe(true)
  expect(readArchive()).toEqual([])
  expect(localStorage.getItem(SAVE_KEY)).toBe('active')
})

it('preserves existing history on failed writes', () => {
  const match = finish(4)
  addArchived(match)
  const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Full')
  })
  try {
    expect(addArchived({ ...match, id: 'new' })).toBe(false)
    expect(readArchive()).toEqual([match])
  } finally {
    blocked.mockRestore()
  }
})
