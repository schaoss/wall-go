import { boardColors, useBoardStyle } from '@/lib/boardStyles'
import { PLAYER_LIST, type AiLevel, type GameMode, type Player } from '@/lib/types'
import { useTranslation } from 'react-i18next'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import GameButton from './ui/GameButton'
import Navbar from './ui/Navbar'
import ConfirmDialog from './ui/ConfirmDialog'
import Board from './Board/Board'
import RuleDialog from './ui/RuleDialog'
import { squareName } from '@/utils/region'
import { useGame } from '@/store'
import { checkGameEnd } from '@/utils/game'
import { getLegalWallActions } from '@/utils/wall'
import { GameEvents } from '@/lib/analytics'
import { useTurn, type AutoPlay } from './useTurn'
import { useMatchHistory } from './useMatchHistory'
import { wallArrow } from '@/utils/aiTrace'
import { ReplayButton, ReplayMarks } from './Board/Replay'
import WallChoices from './Board/WallChoices'

export default function Game({
  gameMode,
  aiSide,
  aiLevel,
  setGameMode,
  dark,
  setDark,
}: {
  gameMode: GameMode
  aiSide: Player
  aiLevel: AiLevel
  setGameMode: (mode: GameMode | null) => void
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const state = useGame()
  const { board, players, turn, phase, stepsTaken, selected, legal, result } = state
  const live = useMemo(() => result ?? checkGameEnd(board, players), [board, players, result])
  const [replay, setReplay] = useState(0)
  const [showRule, setShowRule] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [events] = useState(() => new GameEvents(gameMode, aiLevel, aiSide))
  const onTimeout = useCallback(() => events.timeout(useGame.getState()), [events])
  const [auto, setAuto] = useState<AutoPlay>()
  const onFallback = useCallback(() => events.fallback(), [events])
  const seconds = useTurn(aiLevel, onTimeout, setAuto, onFallback)
  const finished = phase === 'finished'
  const thinking = !finished && gameMode === 'ai' && turn === aiSide
  const active = !finished && !thinking
  const placing = phase === 'placing'
  const color = (p: Player) => t(p === 'R' ? 'game.red' : 'game.blue')
  const last = state.lastPlay
  const lastDir = last?.action.followUp?.dir ?? last?.action.dir
  const choices = active && selected ? getLegalWallActions(board, selected.x, selected.y) : []
  useLayoutEffect(() => {
    events.start()
    const unsubscribe = useGame.subscribe(({ lastPlay }, prev) => {
      if (lastPlay && lastPlay !== prev.lastPlay) events.played(lastPlay.side, lastPlay.automatic)
    })
    const leave = (e: PageTransitionEvent) => {
      if (!e.persisted) events.end(useGame.getState())
    }
    window.addEventListener('pagehide', leave)
    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', leave)
    }
  }, [events])
  useEffect(() => {
    if (finished) events.end(useGame.getState())
  }, [events, finished])
  const home = useMatchHistory(
    finished,
    () => setConfirm(true),
    () => {
      events.end(useGame.getState())
      state.resetGame()
      setGameMode(null)
    },
  )
  const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const liveClock = finished ? undefined : t('game.turn', { color: color(turn) }) + ' · ' + clock
  const notice =
    auto &&
    t(auto.action.dir ? 'game.autoWall' : 'game.autoPlace', {
      color: color(auto.side),
      square: squareName(auto.action.pos),
      direction: auto.action.dir
        ? wallArrow[auto.action.dir] + ' ' + t('game.wall.' + auto.action.dir)
        : '',
    })
  const showTrail = gameMode === 'ai' && !thinking && !selected && state.aiTrail.length > 0
  const marks = useMemo(
    () =>
      showTrail ? (
        <ReplayMarks side={aiSide} key={state.turnId + '-' + replay} trail={state.aiTrail} />
      ) : null,
    [showTrail, aiSide, state.turnId, state.aiTrail, replay],
  )
  const placement = state.stonesPlaced.R + state.stonesPlaced.B - 3
  const instruction = thinking
    ? t('game.thinking')
    : placing
      ? placement === 3
        ? t('game.againBlue')
        : t('game.place')
      : !selected
        ? t('game.select')
        : stepsTaken === 2 || !legal.size
          ? t('game.build')
          : t('game.steps', { count: 2 - stepsTaken })

  return (
    <main style={boardColors(style)} className="match" data-turn={turn}>
      <header>
        <Navbar
          clock={finished ? undefined : clock}
          onUndo={() => {
            setAuto(undefined)
            state.undo()
          }}
          onRedo={() => {
            setAuto(undefined)
            state.redo()
          }}
          canUndo={state.canUndo}
          canRedo={state.canRedo}
          phase={phase}
          onHome={() => (finished ? home() : setConfirm(true))}
          dark={dark}
          setDark={setDark}
        />
      </header>
      <div className="arena">
        <section className="status flex flex-col gap-2" aria-label="Wall Go">
          <div className="flex justify-between items-center gap-1">
            <div>
              <p className="game-phase text-xs font-semibold">
                Wall Go · {t('game.phase.' + phase)}
                {placing && ' ' + placement + '/4'}
                {gameMode === 'ai' ? ' · ' + t('menu.ai.levels.' + aiLevel) : ''}
              </p>
              <h1 className="turn-title font-extrabold" aria-live="polite">
                {finished ? (
                  result?.winner ? (
                    t('game.won', { color: color(result.winner) })
                  ) : (
                    t('game.tie')
                  )
                ) : (
                  <span className="side-name">{t('game.turn', { color: color(turn) })}</span>
                )}
              </h1>
            </div>
            {!finished && (
              <div
                role="timer"
                data-testid="countdown"
                className="timer tabular-nums font-bold px-3 py-1 text-xl"
                data-urgent={seconds <= 10 || undefined}
              >
                {clock}
              </div>
            )}
          </div>
          {!finished && (
            <div className="time-bar h-1 overflow-hidden rounded-full">
              <div
                data-player={turn}
                className="h-full"
                style={{ width: (100 * seconds) / 90 + '%' }}
              />
            </div>
          )}
          <div className="flex gap-2">
            {PLAYER_LIST.map((p) => (
              <div
                key={p}
                className="player-score"
                data-current={(!finished && p === turn) || undefined}
                data-player={p}
              >
                <span className="rounded-full w-3 h-3" />
                <span className="text-sm">
                  {color(p)}
                  {gameMode === 'ai' && aiSide === p ? ' · AI' : ''}
                </span>
                <b className="ml-auto tabular-nums">
                  {placing ? state.stonesPlaced[p] + '/4' : live.score[p]}
                </b>
              </div>
            ))}
          </div>
          {notice && (
            <p className="timeout-note" role="status">
              {notice}
            </p>
          )}
          {finished ? (
            <div data-testid="result" className="text-sm space-y-1">
              <p>
                {t('game.largest')} · {color('R')} {live.largest.R} / {color('B')} {live.largest.B}
              </p>
              <p className="font-semibold">{t('game.reason.' + live.decidedBy)}</p>
            </div>
          ) : (
            <p data-testid="instruction" className="text-sm font-semibold" role="status">
              {selected && active && (
                <span className="mr-2 inline-block font-mono">{squareName(selected)}</span>
              )}
              {instruction}
            </p>
          )}
        </section>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {last &&
            [
              t('game.board.last'),
              color(last.side),
              squareName(last.action.pos),
              lastDir && t('game.board.walls') + ' ' + t('game.wall.' + lastDir),
            ]
              .filter(Boolean)
              .join(' · ')}
        </div>
        <div
          className="playfield"
          aria-busy={thinking}
          onClickCapture={(e) => {
            if ((e.target as Element).closest('button:enabled')) setAuto(undefined)
          }}
        >
          <Board
            keyboard
            position={state}
            placeStone={active && placing ? state.placeStone : undefined}
            selectStone={active && !stepsTaken ? state.selectStone : undefined}
            moveTo={active ? state.moveTo : undefined}
            buildWall={active ? state.buildWall : undefined}
          >
            {marks}
          </Board>
        </div>
        <div className="controls">
          {showTrail && (
            <ReplayButton trail={state.aiTrail} replay={() => setReplay((n) => n + 1)} />
          )}
          {finished ? (
            <div className="flex gap-2">
              <GameButton
                variant="success"
                onClick={() => {
                  events.restart(state)
                  setAuto(undefined)
                  state.resetGame()
                }}
              >
                {t('game.again')}
              </GameButton>
              <GameButton onClick={home}>{t('menu.home')}</GameButton>
            </div>
          ) : selected && active ? (
            <WallChoices
              dirs={choices.flatMap(({ dir }) => (dir ? [dir] : []))}
              choose={(dir) => {
                const square = document.querySelector<HTMLElement>('.square[aria-selected=true]')
                state.buildWall(selected, dir)
                square?.focus({ preventScroll: true })
              }}
            />
          ) : null}
          <GameButton
            text
            onClick={() => {
              events.rules(state)
              setShowRule(true)
            }}
          >
            {t('menu.rule')}
          </GameButton>
        </div>
      </div>
      <RuleDialog
        open={showRule}
        onClose={() => setShowRule(false)}
        clock={liveClock}
        notice={notice}
      />
      <ConfirmDialog
        open={confirm}
        clock={liveClock}
        notice={notice}
        title={t('menu.home')}
        message={t('menu.confirmHome')}
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
        onConfirm={home}
        onCancel={() => setConfirm(false)}
      />
    </main>
  )
}
