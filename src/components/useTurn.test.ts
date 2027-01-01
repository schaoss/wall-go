import { seatsFor } from '@/store/seats'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useGame } from '@/store'
import { useTurn, TURN_MS, TurnClock } from './useTurn'
import { playing } from '@/test/fixtures'

class MockWorker {
  static live = new Set<MockWorker>()
  constructor() {
    MockWorker.live.add(this)
  }
  postMessage = vi.fn()
  terminate() {
    MockWorker.live.delete(this)
  }
  onmessage!: (reply: unknown) => void
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Worker', MockWorker)
  useGame.setState(useGame.getInitialState(), true)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  useGame.setState(useGame.getInitialState(), true)
})
it('reports the actual automatic placement once, without treating it as a worker timeout', () => {
  const timeout = vi.fn()
  const notify = vi.fn()
  const hook = renderHook(() => useTurn(timeout, notify))
  act(() => {
    vi.advanceTimersByTime(TURN_MS)
  })
  expect(timeout).not.toHaveBeenCalled()
  expect(notify).toHaveBeenCalledOnce()
  const { side, action } = notify.mock.calls[0][0]
  expect(side).toBe('R')
  expect(action.type).toBe('place')
  expect(useGame.getState().board[action.pos.y][action.pos.x].stone).toBe('R')
  hook.unmount()
})
it('keeps the same deadline through movement and uses the moved stone at timeout', () => {
  useGame.setState(playing())
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  act(() => {
    vi.advanceTimersByTime(40000)
  })
  act(() => {
    const s = useGame.getState()
    s.selectStone({ x: 0, y: 0 })
    s.moveTo({ x: 0, y: 1 })
  })
  act(() => {
    vi.advanceTimersByTime(49000)
  })
  expect(hook.result.current).toEqual(1)
  act(() => {
    vi.advanceTimersByTime(1000)
  })
  const { board, turn } = useGame.getState()
  expect(turn).toBe('B')
  expect([board[1][0].wallTop, board[1][1].wallLeft, board[2][0].wallTop]).toContain('R')
  expect(MockWorker.live.size).toBe(0)
  hook.unmount()
  expect(vi.getTimerCount()).toBe(0)
})
it('keeps the deadline on undo, redo and a replacement move within one turn', () => {
  useGame.setState(playing())
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  const s = useGame.getState()
  act(() => {
    vi.advanceTimersByTime(35000)
    s.selectStone({ x: 0, y: 0 })
    s.moveTo({ x: 0, y: 1 })
  })
  act(() => s.undo())
  expect(hook.result.current).toBe(55)
  act(() => {
    vi.advanceTimersByTime(10000)
  })
  act(() => s.redo())
  expect(hook.result.current).toBe(45)
  act(() => {
    s.undo()
    s.moveTo({ x: 0, y: 2 })
  })
  expect(useGame.getState().selected).toEqual({ x: 0, y: 2 })
  act(() => {
    vi.advanceTimersByTime(45000)
  })
  expect(useGame.getState().turn).toBe('B')
  expect(hook.result.current).toBe(90)
  hook.unmount()
})
it('bounds a stalled worker, ignores late responses and cleans up after 20 restarts', () => {
  useGame.setState({ seats: seatsFor({ mode: 'ai', side: 'R', level: 'easy' }) })
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  for (let i = 0; i < 20; i++) {
    expect(MockWorker.live.size).toBe(1)
    const [old] = MockWorker.live
    const s = useGame.getState()
    s.placeStone({ x: 0, y: 0 })
    expect(useGame.getState()).toBe(s)
    act(() => s.resetGame(2, s.seats))
    act(() =>
      old.onmessage({ data: { id: s.turnId, action: { type: 'place', pos: { x: 0, y: 0 } } } }),
    )
    expect(useGame.getState().stonesPlaced.R).toBe(2)
  }
  act(() => {
    vi.advanceTimersByTime(1001)
  })
  expect(timeout).toHaveBeenCalledOnce()
  expect(useGame.getState().stonesPlaced.R).toBe(3)
  expect(MockWorker.live.size).toBe(0)
  hook.unmount()
  expect(vi.getTimerCount()).toBe(0)
  vi.advanceTimersByTime(TURN_MS)
  expect(useGame.getState().stonesPlaced.B).toBe(2)
})
it('undo cancels a pending computer turn and redo starts only one new request', () => {
  useGame.setState({ seats: seatsFor({ mode: 'ai', side: 'B', level: 'middle' }) })
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  const s = useGame.getState()
  act(() => s.placeStone({ x: 0, y: 0 }))
  const [old] = MockWorker.live
  const id = useGame.getState().turnId
  act(() => s.undo())
  expect(MockWorker.live.size).toBe(0)
  act(() => s.redo())
  act(() => old.onmessage({ data: { id, action: { type: 'place', pos: { x: 2, y: 0 } } } }))
  expect(MockWorker.live.size).toBe(1)
  expect(useGame.getState().board[0][2].stone).toBe(null)
  hook.unmount()
  expect(MockWorker.live.size).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

it('pauses a restored clock across pagehide, then times out exactly once', () => {
  const notify = vi.fn()
  const timeout = vi.fn()
  const clock = new TurnClock(20000)
  const hook = renderHook(() => useTurn(timeout, notify, undefined, clock))
  act(() => {
    vi.advanceTimersByTime(5000)
    window.dispatchEvent(new Event('pagehide'))
    vi.advanceTimersByTime(150000)
  })
  expect(hook.result.current).toBe(15)
  expect(notify).not.toHaveBeenCalled()
  act(() => {
    window.dispatchEvent(new Event('pageshow'))
    window.dispatchEvent(new Event('pageshow'))
    vi.advanceTimersByTime(15000)
  })
  expect(notify).toHaveBeenCalledOnce()
  expect(useGame.getState().record).toHaveLength(1)
  hook.unmount()
})

it('ignores an obsolete worker even when the same turn resumes', () => {
  useGame.setState({ seats: seatsFor({ mode: 'ai', side: 'R', level: 'hard' }) })
  const onTimeout = vi.fn()
  const hook = renderHook(() => useTurn(onTimeout))
  const [old] = MockWorker.live
  act(() => {
    window.dispatchEvent(new Event('pagehide'))
  })
  expect(MockWorker.live.size).toBe(0)
  act(() => {
    window.dispatchEvent(new Event('pageshow'))
  })
  const [fresh] = MockWorker.live
  const reply = {
    data: { id: useGame.getState().turnId, action: { type: 'place', pos: { x: 0, y: 0 } } },
  }
  act(() => old.onmessage(reply))
  expect(useGame.getState().record).toHaveLength(0)
  act(() => fresh.onmessage(reply))
  expect(useGame.getState().record).toHaveLength(1)
  hook.unmount()
})

it('settles an expired save before starting a new timer', () => {
  const notify = vi.fn()
  const timeout = vi.fn()
  const clock = new TurnClock(0)
  const hook = renderHook(() => useTurn(timeout, notify, undefined, clock))
  expect(notify).toHaveBeenCalledOnce()
  expect(useGame.getState().stonesPlaced).toEqual({ R: 3, B: 2 })
  expect(hook.result.current).toBe(90)
  hook.unmount()
})

const mixedSeats = [
  { side: 'R', controller: 'human' },
  { side: 'B', controller: 'ai', level: 'easy' },
  { side: 'G', controller: 'ai', level: 'hard' },
] as const

function replyWithPlacement(x: number) {
  const [worker] = MockWorker.live
  const id = useGame.getState().turnId
  act(() => worker.onmessage({ data: { id, action: { type: 'place', pos: { x, y: 0 } } } }))
}

it('counts search time toward each AI turn and plays slow replies immediately', () => {
  const get = useGame.getState
  get().resetGame(3, mixedSeats)
  const hook = renderHook(() => useTurn(timeout))
  function timeout() {
    throw Error('Unexpected search timeout')
  }
  act(() => get().placeStone({ x: 0, y: 0 }))
  act(() => vi.advanceTimersByTime(200))
  replyWithPlacement(1)
  act(() => vi.advanceTimersByTime(449))
  expect(get().record).toHaveLength(1)
  act(() => vi.advanceTimersByTime(1))
  expect(get().board[0][1].stone).toBe('B')
  act(() => vi.advanceTimersByTime(850))
  replyWithPlacement(2)
  expect(get().board[0][2].stone).toBe('G')
  // The last seat places twice. Each placement gets its own interval.
  replyWithPlacement(3)
  act(() => vi.advanceTimersByTime(649))
  expect(get().record).toHaveLength(3)
  act(() => vi.advanceTimersByTime(1))
  expect(get().board[0][3].stone).toBe('G')
  hook.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('cancels queued replies on hide, undo and exit, preserving only visible turn time', () => {
  const get = useGame.getState
  get().resetGame(3, mixedSeats)
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  act(() => get().placeStone({ x: 0, y: 0 }))
  replyWithPlacement(1)
  act(() => {
    vi.advanceTimersByTime(250)
    window.dispatchEvent(new Event('pagehide'))
    vi.advanceTimersByTime(TURN_MS)
  })
  expect(get().record).toHaveLength(1)
  act(() => window.dispatchEvent(new Event('pageshow')))
  replyWithPlacement(2)
  act(() => vi.advanceTimersByTime(399))
  expect(get().record).toHaveLength(1)
  act(() => vi.advanceTimersByTime(1))
  expect(get().board[0][1].stone).toBeNull()
  expect(get().board[0][2].stone).toBe('B')
  replyWithPlacement(3)
  act(() => get().undo())
  act(() => vi.advanceTimersByTime(1000))
  expect(get().turn).toBe('R')
  expect(get().board[0][3].stone).toBeNull()
  act(() => get().redo())
  replyWithPlacement(4)
  hook.unmount()
  expect(vi.getTimerCount()).toBe(0)
  expect(timeout).not.toHaveBeenCalled()
})

it('switches levels on each placement and redoes only the recorded part of a pending run', () => {
  const get = useGame.getState
  get().resetGame(3, mixedSeats)
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn(timeout))
  act(() => get().placeStone({ x: 0, y: 0 }))
  const [initial] = MockWorker.live
  function respond(x: number) {
    replyWithPlacement(x)
    act(() => vi.advanceTimersByTime(650))
  }
  respond(1)
  respond(2)
  const invalidated = get().turnId
  expect(get().turn).toBe('G')
  expect(get().aiTrail.map((t) => t.side)).toEqual(['B', 'G'])
  expect(initial.postMessage.mock.calls.map(([q]) => q.level)).toEqual(['easy', 'hard', 'hard'])
  act(() => get().undo())
  expect(MockWorker.live.size).toBe(0)
  expect(get().turn).toBe('R')
  act(() => get().redo())
  const [fresh] = MockWorker.live
  expect(fresh.postMessage).toHaveBeenCalledOnce()
  expect(fresh.postMessage.mock.calls[0][0]).toMatchObject({ level: 'hard', state: { turn: 'G' } })
  act(() =>
    initial.onmessage({
      data: { id: invalidated, action: { type: 'place', pos: { x: 6, y: 0 } } },
    }),
  )
  expect(get().record).toHaveLength(3)
  respond(3)
  respond(4)
  expect(fresh.postMessage.mock.calls.map(([q]) => q.level)).toEqual(['hard', 'easy'])
  expect(get().aiTrail.map((t) => t.side)).toEqual(['B', 'G', 'G', 'B'])
  act(() => get().undo())
  act(() => get().redo())
  expect(fresh.postMessage).toHaveBeenCalledTimes(2)
  expect(get().turn).toBe('R')
  expect(timeout).not.toHaveBeenCalled()
  hook.unmount()
})
it('distinguishes a failed AI reply from the following human timeout', () => {
  const get = useGame.getState
  get().resetGame(3, [
    { side: 'R', controller: 'ai', level: 'beginner' },
    { side: 'B', controller: 'human' },
    { side: 'G', controller: 'human' },
  ])
  const timeout = vi.fn(),
    fallback = vi.fn()
  const hook = renderHook(() => useTurn(timeout, undefined, fallback))
  const [worker] = MockWorker.live
  act(() =>
    worker.onmessage({
      data: { id: get().turnId, action: { type: 'place', pos: { x: 88, y: 0 } } },
    }),
  )
  expect(get().record[0]).toMatchObject({ side: 'R', source: 'fallback' })
  expect(get().canUndo).toBe(false)
  act(() => vi.advanceTimersByTime(TURN_MS))
  expect(get().record[1]).toMatchObject({ side: 'B', source: 'timeout' })
  expect(get().canUndo).toBe(true)
  expect(timeout).not.toHaveBeenCalled()
  expect(fallback).toHaveBeenCalledTimes(2)
  hook.unmount()
})
