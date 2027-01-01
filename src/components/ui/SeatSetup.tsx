import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { boardColors, useBoardStyle } from '@/lib/boardStyles'
import { duelLevel } from '@/lib/preferences'
import { colorName } from '@/lib/playerNames'
import { ALL_PLAYERS, AI_LEVELS, type AiLevel, type Seat } from '@/lib/types'
import { configFor, type MatchConfig } from '@/store/seats'
import { placingTurnIndex } from '@/store/actions'
import { Wordmark } from './SiteLayout'
import '@/assets/seats.css'

interface Draft {
  ai: boolean
  level: AiLevel
}
function initialSeats(): Draft[] {
  const level = duelLevel()
  return [
    { ai: false, level },
    { ai: true, level },
  ]
}

function Difficulty({
  label,
  draft,
  choose,
}: {
  label: string
  draft: Draft
  choose: (level: AiLevel) => void
}) {
  const { t } = useTranslation()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const active = draft.ai ? t('menu.ai.levels.' + draft.level) : 'AI'
  const title = label + ' · AI' + (draft.ai ? ' · ' + active : '')
  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (!open) return
    const list = menu.current!
    const anchor = trigger.current!
    function reposition() {
      const { top, bottom } = anchor.getBoundingClientRect()
      const below = window.innerHeight - bottom
      const flip = below < list.scrollHeight + 10 && top > below
      setAbove(flip)
      list.style.maxHeight = Math.max(50, (flip ? top : below) - 10) + 'px'
    }
    reposition()
    const current = list.querySelector<HTMLButtonElement>('[data-level="' + draft.level + '"]')!
    current.focus({ preventScroll: true })
    list.scrollTop = Math.max(0, current.offsetTop + current.offsetHeight - list.clientHeight + 5)
    const outside = (e: PointerEvent) => {
      if (!anchor.contains(e.target as Node) && !list.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition)
    }
  }, [open, draft.level])
  return (
    <div
      className="seat-picker"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close()
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        if (!open) return setOpen(true)
        const items = Array.from(menu.current!.querySelectorAll('button'))
        const current = items.findIndex((el) => el === document.activeElement)
        const next =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : (current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[next].focus()
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="ai-toggle"
        aria-label={title}
        aria-pressed={draft.ai}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {active}
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div className="seat-menu" role="menu" aria-label={title} ref={menu} data-above={above}>
          {AI_LEVELS.map((level) => {
            const checked = draft.ai && level === draft.level
            return (
              <button
                type="button"
                key={level}
                tabIndex={-1}
                role="menuitemradio"
                aria-checked={checked}
                data-level={level}
                onClick={() => {
                  choose(level)
                  close()
                }}
              >
                {t('menu.ai.levels.' + level)}
                {checked && <span aria-hidden="true">✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function SeatSetup({
  begin,
  back,
}: {
  begin: (config: MatchConfig) => void
  back: () => void
}) {
  const { t } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const [rows, setRows] = useState(initialSeats)
  const count = rows.length
  const decrease = useRef<HTMLButtonElement>(null),
    increase = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    increase.current?.focus({ preventScroll: true })
  }, [])
  function resize(delta: number) {
    const next = count + delta
    if (next !== 2 && next !== 3 && next !== 4) return
    if (next === 2) increase.current?.focus()
    if (next === 4) decrease.current?.focus()
    setRows(delta > 0 ? [...rows, { ...rows[count - 1] }] : rows.slice(0, -1))
  }
  const seats = rows.map(
    ({ ai, level }, i): Seat =>
      ai
        ? { side: ALL_PLAYERS[i], controller: 'ai', level }
        : { side: ALL_PLAYERS[i], controller: 'human' },
  )
  const humans = seats.filter((s) => s.controller === 'human').length
  const config = configFor(seats)
  function setSeat(index: number, draft: Draft) {
    setRows(rows.map((row, i) => (i === index ? draft : row)))
  }
  const secondHuman = useRef<HTMLButtonElement>(null)
  function makeAllHuman() {
    setRows(rows.map((row) => ({ ...row, ai: false })))
    secondHuman.current?.focus({ preventScroll: true })
  }
  function randomStart() {
    if (!config || count !== 2 || humans !== 1) return
    const resolved = configFor(
      Math.random() < 0.5
        ? seats
        : seats.map((_, i) => ({ ...seats[1 - i], side: ALL_PLAYERS[i] })),
    )
    if (resolved) begin(resolved)
  }
  return (
    <section
      className="options seat-setup"
      style={boardColors(style)}
      aria-labelledby="setup-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') back()
      }}
    >
      <div className="seat-heading">
        <h1 id="setup-title">
          <Wordmark /> <span>{t('setup.title')}</span>
        </h1>
        <button className="back" type="button" onClick={back}>
          <span aria-hidden="true">←</span> {t('menu.ai.back')}
        </button>
      </div>
      <div className="seat-count">
        <strong>{t('setup.count')}</strong>
        <div role="group" aria-label={t('setup.count')}>
          <button
            type="button"
            ref={decrease}
            disabled={count === 2}
            aria-label={t('setup.less')}
            onClick={() => resize(-1)}
          >
            −
          </button>
          <output aria-live="polite">{count}</output>
          <button
            type="button"
            ref={increase}
            disabled={count === 4}
            aria-label={t('setup.more')}
            onClick={() => resize(1)}
          >
            ＋
          </button>
        </div>
      </div>
      <div className="seat-list">
        <div className="seat-caption" aria-hidden="true">
          <span>{t('setup.seat')}</span>
          <span>{t('setup.type')}</span>
        </div>
        {rows.map((draft, i) => {
          const side = ALL_PLAYERS[i],
            color = colorName(t, side)
          const label = i + 1 + 'P ' + color
          return (
            <div className="seat-row" key={side} data-seat={side} role="group" aria-label={label}>
              <strong className="seat-symbols">
                <i data-player={side} aria-hidden="true" />
                {i + 1}P <span>{color}</span>
              </strong>
              <div className="seat-switch">
                <button
                  type="button"
                  ref={i === 1 ? secondHuman : undefined}
                  aria-label={label + ' · ' + t('setup.human')}
                  aria-pressed={!draft.ai}
                  onClick={() => setSeat(i, { ...draft, ai: false })}
                >
                  {t('setup.human')}
                </button>
                <Difficulty
                  label={label}
                  draft={draft}
                  choose={(level) => setSeat(i, { ai: true, level })}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="seat-bottom">
        <div className="seat-summary">
          <span aria-live="polite" aria-atomic="true">
            {!config ? (
              <strong role="alert">{t('setup.atLeastOne')}</strong>
            ) : humans === count ? (
              t('setup.humans', { humans })
            ) : (
              t('setup.summary', { humans, bots: count - humans })
            )}
          </span>
          {count - humans >= 2 && (
            <button type="button" className="all-human" onClick={makeAllHuman}>
              {t('setup.allHuman')}
            </button>
          )}
        </div>
        <div className="seat-order">
          <span>{t('setup.order')}</span>
          <ol className="seat-symbols">
            {Array.from({ length: 2 * count }, (_, i) => {
              const index = placingTurnIndex(i, count)
              const seat = seats[index]
              return (
                <li key={i}>
                  <i data-player={seat.side} aria-hidden="true" />
                  {index + 1}
                  <span className="sr-only">
                    {seat.controller === 'ai'
                      ? ' AI ' + t('menu.ai.levels.' + seat.level)
                      : t('setup.human')}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
        <p id="setup-rules">{count === 2 ? t('multi.duelNote') : t('multi.note')}</p>
        <button
          type="button"
          className="seat-start"
          aria-describedby="setup-rules"
          disabled={!config}
          onClick={() => config && begin(config)}
        >
          {t('setup.start')} <span aria-hidden="true">→</span>
        </button>
        {count === 2 && (
          <div className="duel-presets">
            <button
              type="button"
              disabled={humans !== 1}
              onClick={() => setRows([rows[1], rows[0]])}
            >
              {t('setup.swap')}
            </button>
            <button type="button" disabled={humans !== 1} onClick={randomStart}>
              {t('setup.random')}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
