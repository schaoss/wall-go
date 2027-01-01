import { useSiteTheme } from './lib/useSiteTheme'
import { useLayoutEffect, useState } from 'react'
import { useGame } from './store'
import Game from './components/Game'
import Tutorial from './components/Tutorial'
import GameModeMenu from './components/ui/GameModeMenu'
import { rememberDuelLevel } from './lib/preferences'
import { seatsFor } from './store/seats'
import { type MatchStart } from './store/savedGame'

export default function App({ startLesson = false }: { startLesson?: boolean }) {
  const [learning, setLearning] = useState<'guide' | 'home' | null>(startLesson ? 'guide' : null)
  useLayoutEffect(() => {
    // Reload opens the menu, so a previous match guard no longer belongs to this entry.
    if (history.state?.wallGoMatch) {
      history.replaceState({ ...history.state, wallGoMatch: undefined }, '')
    }
    window.dispatchEvent(new Event('wallgo-ready'))
  }, [])
  const [match, setMatch] = useState<MatchStart | null>(null)
  const { dark, setDark } = useSiteTheme()
  useLayoutEffect(() => {
    if (match || learning) return
    const forward = () => {
      if (history.state?.wallGoPanel === 'lesson') setLearning('home')
    }
    window.addEventListener('popstate', forward)
    return () => window.removeEventListener('popstate', forward)
  }, [match, learning])

  if (learning)
    return (
      <Tutorial
        linked={
          learning === 'guide' &&
          document.referrer.startsWith(location.origin + '/') &&
          /\/rules\/(?:[?#].*)?$/.test(document.referrer)
        }
        onExit={() => {
          setLearning(null)
          requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.learn')?.focus())
        }}
        dark={dark}
        setDark={setDark}
      />
    )
  return match === null ? (
    <GameModeMenu
      learn={() => setLearning('home')}
      start={(next) => {
        if (next.saved) {
          useGame.setState({ ...next.saved.position, turnId: useGame.getState().turnId + 1 })
        } else {
          useGame.getState().resetGame(next.config.count, seatsFor(next.config))
          if (next.config.mode === 'ai' && !next.config.seats) rememberDuelLevel(next.config.level)
        }
        setMatch(next)
      }}
      dark={dark}
      setDark={setDark}
    />
  ) : (
    <Game match={match} onHome={() => setMatch(null)} dark={dark} setDark={setDark} />
  )
}
