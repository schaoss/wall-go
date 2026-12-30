import { it, expect, vi, afterEach } from 'vitest'
import { Computer } from './Computer'
import { playing } from '@/test/fixtures'

class FakeWorker {
  static instances: FakeWorker[] = []
  constructor() {
    FakeWorker.instances.push(this)
  }
  postMessage = vi.fn()
  terminate = vi.fn()
  onmessage!: (e: { data: { id: number } }) => void
  onerror!: (e: { preventDefault: () => void }) => void
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  FakeWorker.instances = []
})
it('reuses a worker, ignores duplicate and canceled replies and bounds stalls', () => {
  vi.stubGlobal('Worker', FakeWorker)
  vi.useFakeTimers()
  const computer = new Computer(),
    done = vi.fn()
  expect(FakeWorker.instances).toHaveLength(0)
  computer.request(1, playing(), 'easy', done)
  const first = FakeWorker.instances[0]
  first.onmessage({ data: { id: 1 } })
  const cancel = computer.request(2, playing(), 'easy', done)
  first.onmessage({ data: { id: 1 } })
  expect(FakeWorker.instances).toHaveLength(1)
  cancel()
  first.onmessage({ data: { id: 2 } })
  expect(done).toHaveBeenCalledTimes(1)
  expect(first.terminate).toHaveBeenCalledOnce()
  computer.request(3, playing(), 'beginner', done)
  vi.advanceTimersByTime(501)
  expect(done).toHaveBeenLastCalledWith({ timedOut: true })
  computer.request(4, playing(), 'middle', done)
  FakeWorker.instances[2].onerror({ preventDefault: vi.fn() })
  expect(done).toHaveBeenLastCalledWith({ timedOut: false })
  expect(vi.getTimerCount()).toBe(0)
  expect(done).toHaveBeenCalledTimes(3)
})
