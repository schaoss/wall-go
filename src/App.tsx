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
  const [learning, setLearning] = useState(startLesson)
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('wallgo-ready'))
  }, [])
  const [mode, setMode] = useState<GameMode | null>(null)
  const [aiSide, setAiSide] = useState<AiSide>('B')
  const [aiLevel, setAiLevel] = useState<AiLevel>('middle')
  const { dark, setDark } = useSiteTheme()

  if (learning) return <Tutorial exit={() => setLearning(false)} dark={dark} setDark={setDark} />
  return mode === null ? (
    <GameModeMenu
      learn={() => setLearning(true)}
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
