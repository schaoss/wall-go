import { readPreference, writePreference } from './lib/preferences'
import { useBoardStyle } from './lib/boardStyles'
import { useLayoutEffect, useState } from 'react'
import { useGame } from './store'
import { openRules } from './lib/analytics'
import Game from './components/Game'
import Tutorial from './components/Tutorial'
import GameModeMenu from './components/ui/GameModeMenu'
import RuleDialog from './components/ui/RuleDialog'
import type { AiLevel } from './lib/types'

type GameMode = 'pvp' | 'ai'
type AiSide = 'R' | 'B'

export default function App() {
  const [learning, setLearning] = useState(false)
  const [showRule, setShowRule] = useState(false)
  const [mode, setMode] = useState<GameMode | null>(null)
  const [aiSide, setAiSide] = useState<AiSide>('B')
  const [aiLevel, setAiLevel] = useState<AiLevel>('middle')
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = readPreference('theme')
      if (stored === 'dark') return true
      if (stored === 'light') return false
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  const style = useBoardStyle((s) => s.style)
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = style
    root.classList.toggle('dark', dark)
    const paper = getComputedStyle(root).getPropertyValue('--paper').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper)
  }, [style, dark])
  useLayoutEffect(() => {
    writePreference('theme', dark ? 'dark' : 'light')
  }, [dark])

  if (learning) return <Tutorial exit={() => setLearning(false)} dark={dark} setDark={setDark} />
  return (
    <>
      {mode === null || mode === undefined ? (
        <GameModeMenu
          showingRules={showRule}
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
          dark={dark}
          setDark={setDark}
        />
      )}
      <RuleDialog open={showRule} onClose={() => setShowRule(false)} />
    </>
  )
}
