import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Computer } from '../../agents/Computer'
import { useBoardStyle, boardColors } from '../../lib/boardStyles'
import { readPreference, writePreference } from '../../lib/preferences'
import { nextFrame, showcase, type DemoFrame } from '../../utils/showcase'
import { Artwork } from './Artwork'
import { ReplayMarks } from './Replay'

const pauseKey = 'wallgo.pauseDemo'
const motion = '(prefers-reduced-motion: reduce)'

export default function Demo({ suspended }: { suspended: boolean }) {
  const { t } = useTranslation()
  const style = useBoardStyle((s) => s.style)
  const container = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(
    () =>
      readPreference(pauseKey) === 'true' ||
      (typeof window !== 'undefined' && window.matchMedia(motion).matches),
  )
  const [frame, setFrame] = useState<DemoFrame>({ position: showcase, turnId: 0 })
  const active = visible && !paused && !suspended

  useEffect(() => {
    let inView = false
    const update = () => setVisible(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    observer.observe(container.current!)
    const media = window.matchMedia(motion)
    const reduce = () => {
      if (media.matches) setPaused(true)
    }
    media.addEventListener('change', reduce)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', reduce)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  // Both sides take turns on one dedicated worker. The demo never enters the
  // player's store, turn clock, undo history or match analytics.
  const [engine] = useState(() => new Computer())
  useEffect(() => {
    if (!active) return
    return () => engine.dispose()
  }, [active, engine])

  const { position, last, turnId } = frame
  const finished = position.phase === 'finished'
  useEffect(() => {
    if (!active) return
    let cancel: (() => void) | undefined
    const timer = setTimeout(
      () => {
        if (finished) {
          setFrame(nextFrame(frame))
          return
        }
        cancel = engine.request(turnId, position, 'easy', ({ action }) =>
          setFrame(nextFrame(frame, action)),
        )
      },
      finished ? 5200 : 2900,
    )
    return () => {
      clearTimeout(timer)
      cancel?.()
    }
  }, [active, engine, finished, frame, position, turnId])

  const result = position.result
  const name = paused ? t('demo.play') : t('demo.pause')
  return (
    <div className="sample-board" ref={container} style={boardColors(style)}>
      <div className="demo-position" data-turn={position.turn} data-ply={turnId}>
        <Artwork board={position.board} style={style} label={t('seo.alt')} />
        {last && active && (
          <div className="demo-trail">
            <ReplayMarks key={turnId} {...last} />
          </div>
        )}
      </div>
      <div className="demo-bar">
        <span className="demo-label">
          <span data-player="R">AI{result && ' ' + result.score.R}</span>
          <span>{result ? '–' : 'vs'}</span>
          <span data-player="B">{result && result.score.B + ' '}AI</span>
        </span>
        <button
          type="button"
          aria-label={name}
          title={name}
          onClick={() => {
            writePreference(pauseKey, String(!paused))
            setPaused(!paused)
          }}
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M5 3L17 10L5 17Z' : 'M4 3h4v14H4ZM12 3h4v14h-4Z'} />
          </svg>
        </button>
      </div>
    </div>
  )
}
