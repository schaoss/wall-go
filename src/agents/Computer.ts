import type { choose } from '@/ai/search'
import { budgets, type AiLevel, type GameSnapshot } from '@/lib/types'

type Reply = ReturnType<typeof choose> & { id: number }

// One worker per active AI game, started lazily and reused between turns.
export class Computer {
  private worker?: Worker
  private pending?: number
  private timer?: ReturnType<typeof setTimeout>

  dispose() {
    clearTimeout(this.timer)
    this.worker?.terminate()
    this.worker = undefined
    this.pending = undefined
  }

  request(id: number, state: GameSnapshot, level: AiLevel, done: (reply: Partial<Reply>) => void) {
    if (this.pending !== undefined) this.dispose()
    this.pending = id
    const fail = (timedOut = false) => {
      if (this.pending !== id) return
      this.dispose()
      done({ timedOut })
    }
    try {
      const worker = (this.worker ??= new Worker(new URL('./AIWorker.ts', import.meta.url), {
        type: 'module',
      }))
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (worker !== this.worker || this.pending !== id || data?.id !== id) return
        clearTimeout(this.timer)
        this.pending = undefined
        done(data)
      }
      worker.onerror = (e) => {
        e.preventDefault()
        if (worker === this.worker) fail()
      }
      worker.onmessageerror = () => {
        if (worker === this.worker) fail()
      }
      this.timer = setTimeout(() => fail(true), budgets[level])
      worker.postMessage({ id, state, level })
    } catch {
      fail()
    }
    return () => {
      if (this.pending === id) this.dispose()
    }
  }
}
