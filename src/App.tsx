import { useSiteTheme } from './lib/useSiteTheme'
import { useLayoutEffect, useState } from 'react'
import { useGame } from './store'
import Game from './components/Game'
import Tutorial from './components/Tutorial'
import GameModeMenu from './components/ui/GameModeMenu'
import type { AiLevel } from './lib/types'

type GameMode = 'pvp' | 'ai'
type AiSide = 'R' | 'B'

export default function App({ startLesson = false }: { startLesson?: boolean }) {
  const [learning, setLearning] = useState<'guide' | 'home' | null>(startLesson ? 'guide' : null)
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('wallgo-ready'))
  }, [])
  const [mode, setMode] = useState<GameMode | null>(null)
  const [aiSide, setAiSide] = useState<AiSide>('B')
  const [aiLevel, setAiLevel] = useState<AiLevel>('middle')
  const { dark, setDark } = useSiteTheme()
  useLayoutEffect(() => {
    if (mode || learning) return
    const forward = () => {
      if (history.state?.wallGoPanel === 'lesson') setLearning('home')
    }
    window.addEventListener('popstate', forward)
    return () => window.removeEventListener('popstate', forward)
  }, [mode, learning])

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
  return mode === null ? (
    <GameModeMenu
      learn={() => setLearning('home')}
      start={(m, level, side) => {
        useGame.getState().resetGame()
        useGame.getState().setHumanSide(m === 'ai' ? (side === 'R' ? 'B' : 'R') : null)
        setAiLevel(level)
        setAiSide(side)
        setMode(m)
      }}
      dark={dark}
      setDark={setDark}
    />
  ) : (
    <Game
      gameMode={mode}
      aiSide={aiSide}
      aiLevel={aiLevel}
      setGameMode={setMode}
      dark={dark}
      setDark={setDark}
    />
  )
}
