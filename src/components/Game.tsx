import { boardColors, useBoardStyle } from '@/lib/boardStyles'
import { aiLevel as levelFor } from '@/store/seats'
import type { Player } from '@/lib/types'
import { colorName } from '@/lib/playerNames'
import { breakDestinations } from '@/utils/rules'
import MatchReview from './MatchReview'
import { useTranslation } from 'react-i18next'
import { useCallback, useEffect, useMemo, useState } from 'react'
import GameButton from './ui/GameButton'
import Navbar from './ui/Navbar'
import ConfirmDialog from './ui/ConfirmDialog'
import Board from './Board/Board'
import RuleDialog from './ui/RuleDialog'
import { BreakIcon } from './ui/MultiplayerRules'
import { squareName } from '@/utils/region'
import { useGame } from '@/store'
import { checkGameEnd } from '@/utils/game'
import { getLegalWallActions } from '@/utils/wall'
import { useSavedMatch } from './useSavedMatch'
import type { MatchStart } from '@/store/savedGame'
import { useTurn, type AutoPlay } from './useTurn'
import { useMatchHistory } from './useMatchHistory'
import { wallArrow } from '@/utils/aiTrace'
import { ReplayButton, ReplayMarks } from './Board/Replay'
import WallChoices from './Board/WallChoices'

export default function Game({
  match,
  onHome,
  dark,
  setDark,
}: {
  match: MatchStart
  onHome: () => void
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t } = useTranslation()
  const { mode: gameMode, level: aiLevel, side: aiSide } = match.config
  const style = useBoardStyle((s) => s.style)
  const state = useGame()
  const { board, players, turn, phase, stepsTaken, selected, legal, result } = state
  const live = useMemo(() => result ?? checkGameEnd(board, players), [board, players, result])
  const [replay, setReplay] = useState(0)
  const [showRule, setShowRule] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [review, setReview] = useState(false)
  const {
    events,
    clock: turnClock,
    available,
    completed,
    archived,
    visibility,
    fallback,
    keep,
    exit,
  } = useSavedMatch(match)
  const onTimeout = useCallback(() => events.timeout(useGame.getState()), [events])
  const [auto, setAuto] = useState<AutoPlay>()
  const seconds = useTurn(onTimeout, setAuto, fallback, turnClock, visibility)
  const finished = phase === 'finished'
  const currentLevel = levelFor(state.seats, turn)
  const thinking = !finished && !!currentLevel
  const active = !finished && !thinking
  const placing = phase === 'placing'
  const multi = players.length > 2
  const color = (p: Player) => colorName(t, p)
  const last = state.lastPlay
  const lastStep = last?.action.followUp?.type === 'move' ? last.action.followUp : last?.action
  const lastDir = lastStep?.followUp?.dir ?? lastStep?.dir
  const skipped: Player[] = []
  if (multi && phase === 'playing' && lastDir && last) {
    for (let i = 1; i < players.length; i++) {
      const next = players[(players.indexOf(last.side) + i) % players.length]
      if (next === turn) break
      skipped.push(next)
    }
  }
  const choices = active && selected ? getLegalWallActions(board, selected.x, selected.y) : []
  const breaks = active && selected ? breakDestinations(state, selected) : []
  useEffect(() => {
    if (finished) events.end(useGame.getState())
  }, [events, finished])
  const home = useMatchHistory(
    finished,
    () => setConfirm(true),
    () => {
      exit()
      onHome()
    },
  )
  const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const liveClock = finished ? undefined : t('game.turn', { color: color(turn) }) + ' · ' + clock
  const autoDir = auto?.action.followUp?.dir ?? auto?.action.dir
  const notice =
    auto &&
    t(auto.action.breakWall ? 'multi.autoBreak' : autoDir ? 'game.autoWall' : 'game.autoPlace', {
      color: color(auto.side),
      square: squareName(auto.action.pos),
      direction: autoDir ? wallArrow[autoDir] + ' ' + t('game.wall.' + autoDir) : '',
    })
  // Several AIs can finish the game after the last human move. Keep the final board clear for scoring.
  const showTrail =
    gameMode === 'ai' && !(multi && finished) && !thinking && !selected && state.aiTrail.length > 0
  const marks = useMemo(
    () =>
      showTrail ? (
        <ReplayMarks
          side={aiSide ?? turn}
          key={state.turnId + '-' + replay}
          trail={state.aiTrail}
        />
      ) : null,
    [showTrail, aiSide, turn, state.turnId, state.aiTrail, replay],
  )
  const placement = players.reduce(
    (total, p) => total + (state.stonesPlaced[p] ?? 0),
    multi ? 1 : -3,
  )
  function instruction() {
    if (thinking)
      return (
        (multi ? color(turn) + ' · ' + t('menu.ai.levels.' + currentLevel) + ' · ' : '') +
        t('game.thinking')
      )
    if (placing) {
      return placement === players.length + 1
        ? t('game.placeAgain', { color: color(turn) })
        : t('game.place')
    }
    if (!selected) return t('game.select')
    if (breaks.length) {
      return choices.length
        ? t('multi.breakChoice', { count: 2 - stepsTaken })
        : t('multi.mustBreak')
    }
    if (stepsTaken === 2 || !legal.size) return t('game.build')
    return t('game.steps', { count: 2 - stepsTaken })
  }

  return (
    <main
      style={boardColors(style)}
      className={multi ? 'match multiplayer' : 'match'}
      data-turn={turn}
    >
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
                {multi && ' · ' + t('multi.players', { count: players.length })}
                {placing && ' ' + placement + '/' + players.length * 2}
                {gameMode === 'ai' && !multi ? ' · ' + t('menu.ai.levels.' + aiLevel) : ''}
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
          <div className="scores flex gap-2">
            {players.map((p) => (
              <div
                key={p}
                className="player-score"
                data-current={(!finished && p === turn) || undefined}
                data-player={p}
              >
                <span className="rounded-full w-3 h-3" />
                <span className="text-sm">
                  {color(p)}
                  {levelFor(state.seats, p) &&
                    (multi ? (
                      <small className="seat-level">
                        <span className="ai-prefix">AI · </span>
                        {t('menu.ai.levels.' + levelFor(state.seats, p))}
                      </small>
                    ) : (
                      ' · AI'
                    ))}
                </span>
                {multi &&
                  !placing &&
                  !finished &&
                  (state.breaksUsed.includes(p) ? (
                    <span className="sr-only">{t('multi.spent')}</span>
                  ) : (
                    <span role="img" aria-label={t('multi.available')} title={t('multi.available')}>
                      <BreakIcon />
                    </span>
                  ))}
                <b className="ml-auto tabular-nums">
                  {placing ? state.stonesPlaced[p] + '/' + state.stonesLimit : live.score[p]}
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
                {t('game.largest')} ·{' '}
                {players.map((p) => color(p) + ' ' + live.largest[p]).join(' / ')}
              </p>
              <p className="font-semibold">{t('game.reason.' + live.decidedBy)}</p>
            </div>
          ) : (
            <p data-testid="instruction" className="text-sm font-semibold" role="status">
              {selected && active && (
                <span className="mr-2 inline-block font-mono">{squareName(selected)}</span>
              )}
              {skipped.length > 0 && (
                <span>{t('setup.skip', { colors: skipped.map(color).join(' / ') })} · </span>
              )}
              {instruction()}
            </p>
          )}
        </section>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {last &&
            [
              t('game.board.last'),
              color(last.side),
              (last.action.breakWall || lastStep?.breakWall) && t('multi.break'),
              squareName(lastStep!.pos),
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
          {!available && !finished && (
            <p role="status" className="text-sm">
              {t('save.unavailable')}
            </p>
          )}
          {finished ? (
            <div className="end-actions flex flex-wrap gap-2">
              <GameButton
                variant="success"
                onClick={() => {
                  events.restart(state)
                  setConfirm(false)
                  setAuto(undefined)
                  state.resetGame(match.config.count, state.seats)
                }}
              >
                {t('game.again')}
              </GameButton>
              {completed && (
                <button
                  type="button"
                  className="game-button"
                  data-testid="review-game"
                  onClick={() => setReview(true)}
                >
                  {t('review.open')}
                </button>
              )}
              <GameButton onClick={home}>{t('menu.home')}</GameButton>
            </div>
          ) : selected && active ? (
            <>
              <WallChoices
                dirs={choices.flatMap(({ dir }) => (dir ? [dir] : []))}
                choose={(dir) => {
                  const square = document.querySelector<HTMLElement>('.square[aria-selected=true]')
                  state.buildWall(selected, dir)
                  square?.focus({ preventScroll: true })
                }}
              />
              {!!breaks.length && (
                <div className="directions break-actions">
                  {breaks.map((pos) => {
                    const dir =
                      pos.x !== selected.x
                        ? pos.x > selected.x
                          ? 'right'
                          : 'left'
                        : pos.y > selected.y
                          ? 'bottom'
                          : 'top'
                    return (
                      <button
                        key={dir}
                        data-break={dir}
                        type="button"
                        aria-label={t('multi.breakLabel', {
                          direction: t('game.wall.' + dir),
                          square: squareName(pos),
                        })}
                        onClick={() => {
                          setAuto(undefined)
                          if (state.play({ type: 'move', from: selected, pos, breakWall: true }))
                            document
                              .querySelector<HTMLElement>(
                                `[data-cell-x="${pos.x}"][data-cell-y="${pos.y}"]`,
                              )
                              ?.focus({ preventScroll: true })
                        }}
                      >
                        {t('multi.break')} {wallArrow[dir]} {squareName(pos)}
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          ) : null}
          {showTrail && (
            <ReplayButton
              showSide={multi}
              trail={state.aiTrail}
              replay={() => setReplay((n) => n + 1)}
            />
          )}
          {finished && completed && !archived && <p role="status">{t('multi.historyFailure')}</p>}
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
      {review && completed && <MatchReview initial={completed} onClose={() => setReview(false)} />}
      <RuleDialog
        count={players.length}
        open={showRule}
        onClose={() => setShowRule(false)}
        clock={liveClock}
        notice={notice}
      />
      <ConfirmDialog
        open={confirm && !finished}
        clock={liveClock}
        notice={notice}
        title={t('menu.home')}
        message={available ? t('save.leave') : t('menu.confirmHome')}
        confirmText={t('save.discard')}
        saveText={available && !finished ? t('save.keep') : undefined}
        onSave={() => {
          if (keep()) home()
        }}
        cancelText={t('common.cancel')}
        onConfirm={home}
        onCancel={() => setConfirm(false)}
      />
    </main>
  )
}
