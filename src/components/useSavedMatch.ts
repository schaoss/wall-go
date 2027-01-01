import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { GameEvents } from '@/lib/analytics'
import { useGame } from '@/store'
import { encodeGame, SaveSlot, SAVE_KEY, type MatchStart } from '@/store/savedGame'
import { TurnClock } from './useTurn'

export function useSavedMatch({ config, raw, saved, replaced }: MatchStart) {
  const [events] = useState(() => new GameEvents(config.mode, config.level, config.side))
  const [slot] = useState(() => new SaveSlot(raw))
  const [clock] = useState(() => {
    if (!saved) return new TurnClock()
    // A process kill can skip both visibilitychange and pagehide.
    const elapsed =
      saved.runningSince === undefined ? 0 : Math.max(0, Date.now() - saved.runningSince)
    return new TurnClock(Math.max(0, saved.remainingMs - elapsed))
  })
  const [available, setAvailable] = useState(true)
  const leaving = useRef(false)
  const previous = useRef(replaced)
  const save = useCallback(
    (paused: boolean) => {
      if (leaving.current) return false
      const state = useGame.getState()
      const ok = slot.write(
        state.phase === 'finished'
          ? null
          : encodeGame(state, config, clock.remaining(), paused, events.snapshot()),
      )
      if (ok && previous.current) {
        const old = previous.current
        const { mode, level, side } = old.config
        new GameEvents(mode, level, side).discard(old.progress, old.position)
        previous.current = undefined
      }
      if (!ok && slot.isStale()) events.detach()
      setAvailable(ok)
      return ok
    },
    [slot, clock, config, events],
  )

  useLayoutEffect(() => {
    events.start(saved?.progress)
    save(document.hidden)
    const unsubscribe = useGame.subscribe((state, prev) => {
      if (leaving.current) return
      if (slot.isStale()) events.detach()
      const { lastPlay } = state
      if (lastPlay && lastPlay !== prev.lastPlay) events.played(lastPlay.side, lastPlay.automatic)
      save(document.hidden)
    })
    const changed = (event: StorageEvent) => {
      if ((event.key === SAVE_KEY || event.key === null) && slot.isStale()) {
        events.detach()
        setAvailable(false)
      }
    }
    window.addEventListener('storage', changed)
    return () => {
      unsubscribe()
      window.removeEventListener('storage', changed)
    }
  }, [events, save, saved, slot])

  const visibility = useCallback(
    (hidden: boolean, pausedMs: number) => {
      if (!hidden) events.excludePause(pausedMs)
      save(hidden)
    },
    [events, save],
  )
  const fallback = useCallback(() => {
    events.fallback()
    if (useGame.getState().phase !== 'finished') save(false)
  }, [events, save])

  function keep() {
    if (!save(true)) return false
    leaving.current = true
    return true
  }

  function exit() {
    if (!leaving.current) {
      if (!slot.isStale()) events.end(useGame.getState())
      if (!previous.current) slot.write(null)
    }
    leaving.current = true
    useGame.getState().resetGame()
  }

  return { events, clock, available, visibility, fallback, keep, exit }
}
