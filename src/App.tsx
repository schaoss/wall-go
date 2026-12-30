import { useEffect, useState } from 'react'
import { useGame } from './store'
import { openRules } from './lib/analytics'
import Game from './components/Game'
import Footer from './components/ui/Footer'
import GameModeMenu from './components/ui/GameModeMenu'
import RuleDialog from './components/ui/RuleDialog'
import SeoHelmet from './components/SeoHelmet'
import type { AiLevel } from './lib/types'

type GameMode = 'pvp' | 'ai'
type AiSide = 'R' | 'B'

export default function App() {
  const [showRule, setShowRule] = useState(false)
  const [mode, setMode] = useState<GameMode | null>(null)
  const [aiSide, setAiSide] = useState<AiSide>('B')
  const [aiLevel, setAiLevel] = useState<AiLevel>('middle')
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme')
      if (stored === 'dark') return true
      if (stored === 'light') return false
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  useEffect(() => {
    const root = document.documentElement
    if (dark) {
      root.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [dark])

  return (
    <>
      <SeoHelmet />
      {mode === null || mode === undefined ? (
        <GameModeMenu
          start={(m, level, side) => {
            useGame.getState().resetGame()
            useGame.getState().setHumanSide(m === 'ai' ? (side === 'R' ? 'B' : 'R') : null)
            setAiLevel(level)
            setAiSide(side)
            setMode(m)
          }}
          dark={dark}
          setDark={setDark}
          setShowRule={() => {
            openRules()
            setShowRule(true)
          }}
        />
      ) : (
        <Game
          gameMode={mode}
          aiSide={aiSide}
          aiLevel={aiLevel}
          setGameMode={setMode}
          setShowRule={setShowRule}
          dark={dark}
          setDark={setDark}
        />
      )}
      {!mode && <Footer />}
      <RuleDialog open={showRule} onClose={() => setShowRule(false)} />
    </>
  )
}
