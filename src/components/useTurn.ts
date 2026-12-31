import { useEffect, useState } from 'react'
import type { AiLevel, Player, PlayerAction } from '@/lib/types'
import { useGame } from '@/store'
import { snapshotFromState } from '@/store/gameState'
import { fallback } from '@/utils/rules'
import { Computer } from '@/agents/Computer'

export const TURN_MS = 90000

export type AutoPlay = { side: Player; action: PlayerAction }

export function useTurn(
  level: AiLevel,
  onTimeout: () => void,
  notify?: (play: AutoPlay) => void,
  onFallback?: () => void,
) {
  const [computer] = useState(() => new Computer())
  const [seconds, setSeconds] = useState(TURN_MS / 1000)
  const turnId = useGame((s) => s.turnId)
  useEffect(() => () => computer.dispose(), [computer])
  useEffect(() => {
    const s = useGame.getState()
    if (s.phase === 'finished' || s.turnId !== turnId) {
      computer.dispose()
      return
    }
    const deadline = Date.now() + TURN_MS
    setSeconds(TURN_MS / 1000)
    const finish = (timedOut: boolean) => {
      const current = useGame.getState()
      if (current.turnId !== turnId) return
      const action = fallback(current)
      if (action && current.play(action, turnId)) {
        onFallback?.()
        if (timedOut) notify?.({ side: current.turn, action })
      }
    }
    const timer = setInterval(() => {
      const left = Math.max(0, deadline - Date.now())
      setSeconds(Math.ceil(left / 1000))
      if (!left) finish(true)
    }, 250)
    const cancel =
      s.humanSide && s.turn !== s.humanSide
        ? computer.request(turnId, snapshotFromState(s), level, ({ action, timedOut }) => {
            if (useGame.getState().turnId !== turnId) return
            if (timedOut) onTimeout()
            if (!action || !s.play(action, turnId)) finish(!!timedOut)
          })
        : undefined
    return () => {
      clearInterval(timer)
      cancel?.()
    }
  }, [turnId, level, computer, onTimeout, notify, onFallback])
  return seconds
}
