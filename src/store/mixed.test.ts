import { beforeEach, expect, it } from 'vitest'
import { AI_LEVELS, ALL_PLAYERS, type Seat, type Seats } from '@/lib/types'
import { GameEvents } from '@/lib/analytics'
import { legalTurns } from '@/utils/rules'
import { useGame } from './index'
import { seatsFor, configFor } from './seats'
import { decodeGame, encodeGame } from './savedGame'
import { addArchived, readArchive, reviewFrames } from './archive'

const current = useGame.getState
const seats: Seats = [
  { side: 'R', controller: 'human' },
  { side: 'B', controller: 'ai', level: 'hard' },
  { side: 'G', controller: 'human' },
  { side: 'Y', controller: 'ai', level: 'beginner' },
]
function save() {
  return encodeGame(
    current(),
    configFor(current().seats)!,
    30100,
    true,
    new GameEvents(configFor(current().seats)!).snapshot(),
  )
}
beforeEach(() => {
  localStorage.clear()
  useGame.setState(useGame.getInitialState(), true)
})

it.each([
  [2, 9],
  [3, 61],
  [4, 369],
] as const)('round-trips all allowed controller and level choices for %i seats', (count, total) => {
  let valid = 0
  for (let k = 0; k < 5 ** count; k++) {
    const draft = ALL_PLAYERS.slice(0, count).map((side, i): Seat => {
      const n = Math.floor(k / 5 ** i) % 5
      return n ? { side, controller: 'ai', level: AI_LEVELS[n - 1] } : { side, controller: 'human' }
    })
    const config = configFor(draft)
    if (!draft.some((s) => s.controller === 'human')) {
      expect(config).toBeNull()
      continue
    }
    valid++
    expect(seatsFor(config!)).toEqual(draft)
    current().resetGame(count, draft)
    const first = current()
    expect(
      first.play(legalTurns(first)[0], draft[0].controller === 'ai' ? first.turnId : undefined),
    ).toBe(true)
    const raw = save()
    const version = count === 2 ? 1 : draft.some((s) => s.controller === 'ai') ? 3 : 2
    expect(JSON.parse(raw).version).toBe(version)
    const restored = decodeGame(raw)!
    expect(restored.position.seats).toEqual(draft)
    expect(restored.position.board).toEqual(current().board)
    expect(restored.config).toEqual(config)
  }
  expect(valid).toBe(total)
})

function start() {
  current().resetGame(4, seats)
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [6, 0],
    [0, 6],
    [6, 6],
    [6, 3],
    [1, 4],
    [0, 2],
  ]) {
    const s = current()
    const ai = s.turn === 'B' || s.turn === 'Y'
    if (ai) expect(s.play({ type: 'place', pos: { x, y } })).toBe(false)
    expect(s.play({ type: 'place', pos: { x, y } }, ai ? s.turnId : undefined)).toBe(true)
  }
  const s = current()
  expect(s.play({ type: 'wall', pos: { x: 0, y: 0 }, dir: 'bottom' })).toBe(true)
}
it('undo across computers stops at each human and redo keeps each exact action after reload', () => {
  start()
  const s = current()
  expect(s.turn).toBe('B')
  s.undo()
  expect(current().turn).toBe('R')
  s.undo()
  expect(current().turn).toBe('R')
  expect(current().aiTrail.map((t) => t.side)).toEqual(['B'])
  s.undo()
  expect(current().turn).toBe('G')
  expect(current().aiTrail.map((t) => t.side)).toEqual(['Y', 'Y'])
  s.undo()
  expect(current().turn).toBe('G')
  expect(current().aiTrail.map((t) => t.side)).toEqual(['B'])
  useGame.setState(decodeGame(save())!.position)
  for (let i = 0; i < 4; i++) current().redo()
  expect(current().turn).toBe('B')
  expect(current().board).toEqual(s.board)
  expect(current().record).toEqual(s.record)
  expect(current().canRedo).toBe(false)
})
it('rejects a changed seat order, missing levels, invented action sources and incomplete redo', () => {
  start()
  current().undo()
  const data = JSON.parse(save())
  const original = current()
  const [red, blue, green, yellow] = data.seats
  for (const patch of [
    { version: 2 },
    { cursor: 1 },
    { rules: 'local-3p-v1' },
    { seats: [blue, red, green, yellow] },
    { seats: [red, { ...blue, level: 'wrong' }, green, yellow] },
    { seats: [red, { side: 'B', controller: 'ai' }, green, yellow] },
    { seats: [{ ...red, level: 'hard' }, blue, green, yellow] },
    { seats: data.seats.map((s: Seat) => ({ ...s, controller: 'ai', level: 'easy' })) },
    { plays: [{ ...data.plays[0], source: 'ai' }, ...data.plays.slice(1)] },
    { plays: [data.plays[0], { ...data.plays[1], source: 'timeout' }, ...data.plays.slice(2)] },
    { plays: [...data.plays.slice(0, -1), { ...data.plays.at(-1), source: undefined }] },
  ])
    expect(decodeGame(JSON.stringify({ ...data, ...patch }))).toBeNull()
  expect(current()).toBe(original)
})
it('keeps both break orders atomic through save, undo, redo, archive and review', () => {
  for (const first of [true, false]) {
    current().resetGame(4, seats)
    for (const [x, y] of [
      [0, 0],
      [first ? 1 : 2, 0],
      [6, 0],
      [0, 6],
      [6, 6],
      [6, 3],
      [1, 4],
      [0, 2],
    ]) {
      const s = current()
      s.play(
        { type: 'place', pos: { x, y } },
        s.turn === 'B' || s.turn === 'Y' ? s.turnId : undefined,
      )
    }
    // Red builds a wall and vacates the far side on the next turn.
    for (const [x, y, dir] of [
      [0, 0, 'right'],
      [first ? 1 : 2, 0, 'bottom'],
      [6, 0, 'bottom'],
      [0, 6, 'top'],
    ] as const) {
      const now = current()
      expect(
        now.play(
          { type: 'wall', pos: { x, y }, dir },
          now.turn === 'B' || now.turn === 'Y' ? now.turnId : undefined,
        ),
      ).toBe(true)
    }
    expect(current().play({ type: 'move', from: { x: 0, y: 0 }, pos: { x: 0, y: 1 } })).toBe(true)
    expect(current().play({ type: 'wall', pos: { x: 0, y: 1 }, dir: 'right' })).toBe(true)
    const s = current()
    const action = legalTurns(s).find(
      (a) => a.followUp?.type === 'move' && !!a.breakWall === first,
    )!
    expect(action).toBeTruthy()
    expect(
      s.play({ ...action, followUp: { ...action.followUp!, followUp: undefined } }, s.turnId),
    ).toBe(false)
    expect(current()).toBe(s)
    expect(s.play(action, s.turnId)).toBe(true)
    const after = current()
    expect(after.aiTrail.at(-1)?.breakStep).toBe(first ? 1 : 2)
    expect(after.breaksUsed).toEqual(['B'])
    after.undo()
    expect(current().breaksUsed).toEqual([])
    const raw = save()
    const invalid = JSON.parse(raw)
    delete invalid.plays.at(-1).action.followUp.followUp
    expect(decodeGame(JSON.stringify(invalid))).toBeNull()
    useGame.setState(decodeGame(raw)!.position)
    current().redo()
    expect(current().board).toEqual(after.board)
    expect(current().breaksUsed).toEqual(['B'])
    expect(current().aiTrail).toEqual(after.aiTrail)
    for (let i = 0; i < 90 && !current().result; i++) {
      const now = current()
      expect(now.play(legalTurns(now, true)[0], now.turnId, true)).toBe(true)
    }
    const end = current()
    expect(end.result?.finished).toBe(true)
    expect(
      addArchived({
        id: String(first),
        finishedAt: 1,
        plays: end.record,
        config: configFor(seats)!,
        result: end.result!,
      }),
    ).toBe(true)
    const archive = readArchive()[0]
    expect(archive.id).toBe(String(first))
    expect(archive.config.seats).toEqual(seats)
    const frames = reviewFrames(archive)
    expect(frames[14].position.board).toEqual(after.board)
    expect(frames[14].plays).toHaveLength(1)
    expect(frames.at(-1)?.position.result).toEqual(end.result)
    expect(frames.at(-1)?.position.board).toEqual(end.board)
  }
})
