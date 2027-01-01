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
  const hook = renderHook(() => useTurn('easy', timeout, notify))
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
  const hook = renderHook(() => useTurn('hard', timeout))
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
  const hook = renderHook(() => useTurn('middle', timeout))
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
  useGame.setState({ humanSide: 'B' })
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn('easy', timeout))
  for (let i = 0; i < 20; i++) {
    expect(MockWorker.live.size).toBe(1)
    const [old] = MockWorker.live
    const s = useGame.getState()
    s.placeStone({ x: 0, y: 0 })
    expect(useGame.getState()).toBe(s)
    act(() => s.resetGame())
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
  useGame.setState({ humanSide: 'R' })
  const timeout = vi.fn()
  const hook = renderHook(() => useTurn('middle', timeout))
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
  const hook = renderHook(() => useTurn('easy', timeout, notify, undefined, clock))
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
  useGame.setState({ humanSide: 'B' })
  const onTimeout = vi.fn()
  const hook = renderHook(() => useTurn('hard', onTimeout))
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
  const hook = renderHook(() => useTurn('easy', timeout, notify, undefined, clock))
  expect(notify).toHaveBeenCalledOnce()
  expect(useGame.getState().stonesPlaced).toEqual({ R: 3, B: 2 })
  expect(hook.result.current).toBe(90)
  hook.unmount()
})
