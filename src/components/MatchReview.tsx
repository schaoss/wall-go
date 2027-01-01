import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { boardColors, boards, useBoardStyle } from '@/lib/boardStyles'
import { aiLevel } from '@/store/seats'
import { colorName, seatSummary } from '@/lib/playerNames'
import { AI_LEVELS, ALL_PLAYERS, type HistoryFrame, type Player } from '@/lib/types'
import {
  clearArchive,
  readArchive,
  removeArchived,
  reviewFrames,
  type ArchivedMatch,
} from '@/store/archive'
import { traceAction, wallArrow } from '@/utils/aiTrace'
import { checkGameEnd, type GameResult } from '@/utils/game'
import { squareName } from '@/utils/region'
import { Artwork } from './Board/Artwork'
import { ReplayMarks } from './Board/Replay'
import ConfirmDialog from './ui/ConfirmDialog'
import Modal from './ui/Modal'
import '@/assets/review.css'

function matchup(t: TFunction, { config }: ArchivedMatch) {
  if (config.seats) return seatSummary(t, config.seats)
  return config.mode === 'ai'
    ? t('review.versus', {
        level: t('menu.ai.levels.' + config.level),
        color: colorName(t, config.side),
      })
    : t('multi.players', { count: config.count ?? 2 })
}

function outcome(t: TFunction, result: GameResult) {
  return result.winner ? t('game.won', { color: colorName(t, result.winner) }) : t('game.tie')
}

function tieBreak(t: TFunction, result: GameResult, players: Player[]) {
  if (result.decidedBy !== 'largest' && !result.tie) return ''
  const areas = players.map((side) => colorName(t, side) + ' ' + result.largest[side])
  return t('game.largest') + ' · ' + areas.join(' / ')
}

function Scores({ players, result }: { players: Player[]; result: GameResult }) {
  const { t } = useTranslation()
  return (
    <span className="review-scores">
      <span className="sr-only">{t('game.board.territory')}</span>
      {players.map((side) => (
        <span key={side} data-player={side}>
          {colorName(t, side)} <b>{result.score[side]}</b>
        </span>
      ))}
    </span>
  )
}

function Stats({ games }: { games: ArchivedMatch[] }) {
  const { t, i18n } = useTranslation()
  const ai = games.filter((game) => game.config.mode === 'ai' && !game.config.seats)
  if (!ai.length) return null
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' })
  return (
    <table className="review-stats">
      <caption>{t('review.stats')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('menu.ai.level')}</th>
          <th scope="col">{t('review.rate')}</th>
          <th scope="col">{t('review.record')}</th>
          <th scope="col">{t('review.streak')}</th>
        </tr>
      </thead>
      <tbody>
        {AI_LEVELS.map((level) => {
          // History is newest first. A draw also ends the current winning streak.
          const played = ai.filter((game) => game.config.level === level)
          const won = (g: ArchivedMatch) => !!g.result.winner && g.result.winner !== g.config.side
          const wins = played.filter(won).length
          const losses = played.filter((g) => g.result.winner === g.config.side).length
          const stop = played.findIndex((game) => !won(game))
          return (
            <tr key={level}>
              <th scope="row">{t('menu.ai.levels.' + level)}</th>
              <td>{played.length ? percent.format(wins / played.length) : '—'}</td>
              <td>{[wins, played.length - wins - losses, losses].join(' · ')}</td>
              <td>{stop === -1 ? wins : stop}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const controls = {
  start: 'M5 4v16 M19 5l-9 7 9 7',
  prev: 'M16 5l-8 7 8 7',
  play: 'M6 4l13 8-13 8Z',
  pause: 'M8 5v14M16 5v14',
  next: 'M8 5l8 7-8 7',
  end: 'M19 4v16 M5 5l9 7-9 7',
}

function DownloadBoard({ final, result }: { final: HistoryFrame; result: GameResult }) {
  const { t } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const palette = boards[style]
  const image = useRef<SVGSVGElement>(null)
  const title = t('review.download')
  function download() {
    if (!image.current) return
    const svg = new XMLSerializer().serializeToString(image.current)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    link.download = 'wall-go.svg'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <>
      <button
        type="button"
        className="review-download"
        aria-label={title}
        title={title}
        onClick={download}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div hidden>
        <svg ref={image} width="880" height="1000" viewBox="0 0 880 1000">
          <rect width="880" height="1000" fill={palette.frame} />
          <g fontFamily="sans-serif" fontWeight="700" fill={palette.text}>
            <text x="40" y="61" fontSize="36">
              Wall Go
            </text>
            <text x="840" y="61" fontSize="32" textAnchor="end">
              {outcome(t, result)}
            </text>
            {final.players.map((side, i) => (
              <text
                key={side}
                x={40 + ((i + 0.5) * 800) / final.players.length}
                y="952"
                fontSize="28"
                textAnchor="middle"
              >
                {colorName(t, side)} {result.score[side]}
              </text>
            ))}
            <text x="440" y="981" fontSize="19" textAnchor="middle">
              {tieBreak(t, result, final.players)}
            </text>
          </g>
          <svg x="40" y="96" width="800" height="800">
            <Artwork board={final.board} style={style} />
          </svg>
        </svg>
      </div>
    </>
  )
}

function Replay({ game }: { game: ArchivedMatch }) {
  const { t } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const frames = useMemo(() => reviewFrames(game), [game])
  const last = frames.length - 1
  const [index, setIndex] = useState(last)
  const [playing, setPlaying] = useState(false)
  const slider = useRef<HTMLInputElement>(null)
  useEffect(() => slider.current?.focus(), [])
  useEffect(() => {
    if (!playing) return
    const pause = () => setPlaying(false)
    const timer = window.setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 === last) pause()
    }, 1500)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing, index, last])

  if (last < 1) return <p role="alert">{t('review.unavailable')}</p>

  function seek(to: number) {
    setPlaying(false)
    setIndex(Math.max(0, Math.min(to, last)))
  }
  function toggle() {
    if (index === last) setIndex(0)
    setPlaying(!playing)
  }
  const { position, plays } = frames[index]
  const result = position.result ?? checkGameEnd(position.board, position.players)
  const detail = tieBreak(t, result, position.players)
  const turn = t('review.turn', { current: index, total: last })
  const first = plays[0]
  // Human steps are separate actions. An AI move can carry its wall as a follow-up.
  const trace = first && traceAction(frames[index - 1].position.board, first.action)
  for (const { action } of plays.slice(1)) {
    if (action.type === 'move') {
      if (action.breakWall) trace.breakStep = trace.path.length
      trace.path.push(action.pos)
    }
    if (action.dir) trace.wall = action.dir
  }
  const path = trace?.path.map(squareName).join(' → ')
  const level = game.config.seats && first && aiLevel(game.config.seats, first.side)
  const move =
    trace &&
    [
      colorName(t, first.side),
      level && 'AI ' + t('menu.ai.levels.' + level),
      first.action.type === 'place' ? t('review.place', { square: path }) : path,
      trace.breakStep && t('review.break'),
      trace.wall &&
        wallArrow[trace.wall] + ' ' + t('review.wall', { direction: t('game.wall.' + trace.wall) }),
      plays.some(
        (play) =>
          play.source === 'timeout' ||
          (!play.source &&
            play.automatic &&
            (game.config.mode !== 'ai' || play.side !== game.config.side)),
      ) && t('review.timeout'),
      first.source === 'fallback' && t('setup.fallback'),
    ]
      .filter(Boolean)
      .join(' · ')

  function button(id: keyof typeof controls, click: () => void, disabled = false) {
    const label = t('review.' + id)
    return (
      <button
        className="game-button"
        type="button"
        onClick={click}
        disabled={disabled}
        aria-label={label}
        title={label}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={controls[id]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    )
  }
  return (
    <div
      className="review-player"
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return
        if (e.key === 'ArrowLeft') seek(index - 1)
        else if (e.key === 'ArrowRight') seek(index + 1)
        else if (e.key === 'Home') seek(0)
        else if (e.key === 'End') seek(last)
        else if (e.key === ' ' && e.target === slider.current) toggle()
        else return
        e.preventDefault()
      }}
    >
      <div className="board-frame">
        <Artwork
          board={position.board}
          style={style}
          label={turn + ' · ' + (move || t('review.initial'))}
        />
        {trace && (
          <div className="demo-trail">
            <ReplayMarks key={index} side={first.side} trail={[trace]} />
          </div>
        )}
      </div>
      <div className="review-info">
        <div aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
          <div className="review-turn">
            <strong>{turn}</strong>
            {index === last && <b>{outcome(t, game.result)}</b>}
          </div>
          <p className="review-move">{move || t('review.initial')}</p>
          <Scores players={position.players} result={result} />
          {detail && <small>{detail}</small>}
        </div>
        <div className="review-slider">
          <input
            ref={slider}
            type="range"
            aria-label={t('review.open')}
            aria-valuetext={turn}
            min={0}
            max={last}
            value={index}
            onChange={(e) => seek(e.currentTarget.valueAsNumber)}
          />
          <DownloadBoard final={frames[last].position} result={game.result} />
        </div>
        <div className="review-controls">
          {button('start', () => seek(0), !index)}
          {button('prev', () => seek(index - 1), !index)}
          {button(playing ? 'pause' : 'play', toggle)}
          {button('next', () => seek(index + 1), index === last)}
          {button('end', () => seek(last), index === last)}
        </div>
      </div>
    </div>
  )
}

export default function MatchReview({
  onClose,
  initial,
}: {
  onClose: () => void
  initial?: ArchivedMatch
}) {
  const { t, i18n } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const [games, setGames] = useState(() => (initial ? [] : readArchive()))
  const [game, setGame] = useState(initial)
  const [pending, setPending] = useState<ArchivedMatch | 'all'>()
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string>()
  const row = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!game) row.current?.focus()
  }, [game])
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
  const title = t(game ? 'review.open' : 'review.history')
  const back = game && !initial
  const close = back ? () => setGame(undefined) : onClose
  const all = pending === 'all'
  const remove = t(all ? 'review.clear' : 'review.remove')
  function confirm() {
    if (!pending) return
    const ok = all ? clearArchive() : removeArchived(pending.id)
    setFailed(!ok)
    if (ok) setGames(readArchive())
    setPending(undefined)
  }
  return (
    <>
      <Modal key={game?.id} title={title} onCancel={pending ? () => setPending(undefined) : close}>
        <div className={game ? 'review viewing' : 'review'} style={boardColors(style)}>
          <div className="review-heading">
            <div>
              <h2>{title}</h2>
              <p>{game ? matchup(t, game) : t('review.local')}</p>
            </div>
            <button type="button" className="game-button" onClick={close}>
              {t(back ? 'review.history' : 'rule.close')}
            </button>
          </div>
          {game ? (
            <Replay game={game} />
          ) : (
            <div className="review-list">
              {failed && <p role="alert">{t('review.failed')}</p>}
              {!games.length && <p role="status">{t('review.empty')}</p>}
              <Stats games={games} />
              <ul>
                {games.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="review-row"
                      ref={item.id === selected ? row : null}
                      onClick={() => {
                        setSelected(item.id)
                        setGame(item)
                      }}
                    >
                      <span className="review-item">
                        <strong>{matchup(t, item)}</strong>
                        <time dateTime={new Date(item.finishedAt).toISOString()}>
                          {date.format(item.finishedAt)}
                        </time>
                      </span>
                      <span className="review-item">
                        <b>{outcome(t, item.result)}</b>
                        <Scores
                          players={ALL_PLAYERS.slice(0, item.config.count ?? 2)}
                          result={item.result}
                        />
                      </span>
                    </button>
                    <button
                      className="review-remove"
                      type="button"
                      title={t('review.remove')}
                      aria-label={t('review.remove') + ' · ' + date.format(item.finishedAt)}
                      onClick={() => setPending(item)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              {games.length > 0 && (
                <button type="button" className="action-link" onClick={() => setPending('all')}>
                  {t('review.clear')}
                </button>
              )}
            </div>
          )}
        </div>
      </Modal>
      <ConfirmDialog
        open={!!pending}
        title={remove}
        confirmText={remove}
        message={t(all ? 'review.clearPrompt' : 'review.removePrompt')}
        cancelText={t('common.cancel')}
        onCancel={() => setPending(undefined)}
        onConfirm={confirm}
      />
    </>
  )
}
