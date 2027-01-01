import { useEffect, useState } from 'react'
import { aiLevel } from '@/store/seats'
import { TURN_MS, type Player, type PlayerAction } from '@/lib/types'
import { useGame } from '@/store'
import { snapshotFromState } from '@/store/gameState'
import { fallback } from '@/utils/rules'
import { Computer } from '@/agents/Computer'

export { TURN_MS }

const MULTI_AI_MIN_TURN_MS = 650

// The store subscription and the timer read the same deadline, even before
// React runs the effect for a newly accepted turn.
export class TurnClock {
  private id = useGame.getState().turnId
  private deadline: number
  private pausedAt?: number

  constructor(remaining = TURN_MS) {
    this.deadline = Date.now() + remaining
  }
  remaining() {
    const now = this.pausedAt ?? Date.now()
    const id = useGame.getState().turnId
    if (id !== this.id) {
      this.id = id
      this.deadline = now + TURN_MS
    }
    return Math.min(TURN_MS, Math.max(0, this.deadline - now))
  }
  pause() {
    this.pausedAt ??= Date.now()
  }
  resume() {
    if (this.pausedAt === undefined) return
    const ms = Math.max(0, Date.now() - this.pausedAt)
    this.deadline += ms
    this.pausedAt = undefined
    return ms
  }
}

export type AutoPlay = { side: Player; action: PlayerAction }

export function useTurn(
  onTimeout: () => void,
  notify?: (play: AutoPlay) => void,
  onFallback?: () => void,
  savedClock?: TurnClock,
  onVisibility?: (hidden: boolean, pausedMs: number) => void,
) {
  const [computer] = useState(() => new Computer())
  const [clock] = useState(() => savedClock ?? new TurnClock())
  const [seconds, setSeconds] = useState(() => Math.ceil(clock.remaining() / 1000))
  const turnId = useGame((s) => s.turnId)
  useEffect(() => () => computer.dispose(), [computer])
  useEffect(() => {
    const s = useGame.getState()
    if (s.phase === 'finished' || s.turnId !== turnId) {
      computer.dispose()
      return
    }
    const level = aiLevel(s.seats, s.turn)
    let timer: ReturnType<typeof setInterval> | undefined
    let pendingPlay: ReturnType<typeof setTimeout> | undefined
    let cancel: (() => void) | undefined
    const finish = (timedOut: boolean) => {
      const current = useGame.getState()
      if (current.turnId !== turnId) return
      const action = fallback(current)
      if (action && current.play(action, turnId, true)) {
        onFallback?.()
        if (timedOut) notify?.({ side: current.turn, action })
      }
    }
    const tick = () => {
      const left = clock.remaining()
      setSeconds(Math.ceil(left / 1000))
      if (!left) finish(true)
      return left
    }
    const stop = () => {
      clearInterval(timer)
      timer = undefined
      clearTimeout(pendingPlay)
      cancel?.()
    }
    const hide = () => {
      clock.pause()
      stop()
      onVisibility?.(true, 0)
    }
    const show = () => {
      if (document.hidden || timer !== undefined || useGame.getState().turnId !== turnId) return
      const pausedMs = clock.resume()
      if (pausedMs !== undefined) onVisibility?.(false, pausedMs)
      if (!tick()) return
      timer = setInterval(tick, 250)
      if (level) {
        const multipleAI = s.seats.some((seat) => seat.controller === 'ai' && seat.side !== s.turn)
        cancel = computer.request(turnId, snapshotFromState(s), level, ({ action, timedOut }) => {
          const play = () => {
            const current = useGame.getState()
            if (
              current.turnId !== turnId ||
              current.turn !== s.turn ||
              aiLevel(current.seats, current.turn) !== level
            )
              return
            if (!clock.remaining()) return finish(true)
            if (timedOut) onTimeout()
            if (!action || !s.play(action, turnId)) finish(!!timedOut)
          }
          // Pace the visible turn, including search time and excluding time in the background.
          const elapsed = TURN_MS - clock.remaining()
          if (multipleAI && elapsed < MULTI_AI_MIN_TURN_MS)
            pendingPlay = setTimeout(play, MULTI_AI_MIN_TURN_MS - elapsed)
          else play()
        })
      }
    }
    const visibility = () => (document.hidden ? hide() : show())
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    visibility()
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      stop()
    }
  }, [turnId, computer, onTimeout, notify, onFallback, clock, onVisibility])
  return seconds
}
