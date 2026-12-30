import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { lessonFrames } from '@/utils/lesson'
import { checkGameEnd } from '@/utils/game'
import { same } from '@/utils/move'
import { BOARD_SIZE, type WallDir } from '@/lib/types'
import Board from './Board/Board'
import { ReplayMarks } from './Board/Replay'
import WallChoices from './Board/WallChoices'
import LanguageThemeSwitcher from './ui/LanguageThemeSwitcher'

export default function Tutorial({
  exit,
  dark,
  setDark,
}: {
  exit: () => void
  dark: boolean
  setDark: (d: boolean | ((d: boolean) => boolean)) => void
}) {
  const { t } = useTranslation()
  const [frames] = useState(lessonFrames)
  const [index, setIndex] = useState(0)
  const [mistake, setMistake] = useState<'preview' | number>()
  const arena = useRef<HTMLDivElement>(null)
  const { step, name, chapter, position: original, preview, reply } = frames[index]
  const reviewing = mistake === 'preview'
  const position = reviewing && preview ? preview : original
  const { score } = checkGameEnd(position.board, position.players)
  const points = { score: score.R, blue: score.B }
  const dirs =
    step.type === 'wall'
      ? step.alternative
        ? [step.alternative, step.dir]
        : [step.dir]
      : undefined
  const guide =
    !reviewing && 'pos' in step
      ? { pos: step.pos, other: step.type === 'select' ? step.alternative : undefined, dirs }
      : undefined
  const go = (to: number) => {
    setMistake(undefined)
    setIndex(to)
  }
  const next = () => go(index + 1)
  const chooseWall = (dir: WallDir) => {
    if (step.type === 'wall' && dir === step.dir) next()
    else setMistake('preview')
  }
  useEffect(() => {
    const target = arena.current?.querySelector<HTMLButtonElement>(
      '.board-grid button:enabled,.lesson-answers button,.finish',
    )
    target?.focus({ preventScroll: true })
  }, [index, reviewing])
  useEffect(() => {
    function leave(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]'))
        exit()
    }
    document.addEventListener('keydown', leave)
    return () => document.removeEventListener('keydown', leave)
  }, [exit])

  const prompt = reviewing ? 'lesson.' + name + '.retry' : 'lesson.' + name + '.body'
  const gap =
    step.type === 'wall' && reviewing
      ? `M${step.pos.x * 100 + 50} ${step.pos.y * 100 + 50}` +
        { top: 'v-100', bottom: 'v100', left: 'h-100', right: 'h100' }[step.dir]
      : undefined
  return (
    <main className="match lesson">
      <header>
        <button type="button" className="exit-lesson" onClick={exit}>
          ← {t('nav.menu')}
        </button>
        <LanguageThemeSwitcher dark={dark} setDark={setDark} />
      </header>
      <div className="arena" ref={arena}>
        <section className="status">
          <div className="lesson-heading">
            <strong>{t('lesson.chapters.' + chapter)}</strong>
            {(chapter === 'strategy' || chapter === 'endgame' || reviewing) && (
              <span className="lesson-score">
                <span>
                  {t('game.red')} {score.R}
                </span>
                <span>
                  {t('game.blue')} {score.B}
                </span>
              </span>
            )}
            <span>
              {index + 1} / {frames.length}
            </span>
          </div>
          <div className="lesson-progress" aria-hidden="true">
            {frames.map((item, i) => (
              <span key={item.name} data-active={i <= index} />
            ))}
          </div>
          <div role="status" aria-atomic="true">
            <h1>{t(reviewing ? 'lesson.preview' : 'lesson.' + name + '.title', points)}</h1>
            <p>{t(typeof mistake === 'number' ? 'lesson.count.hint' + mistake : prompt, points)}</p>
          </div>
        </section>
        <div className="playfield">
          <Board
            position={position}
            guide={guide}
            placeStone={guide && step.type === 'place' ? next : undefined}
            selectStone={
              guide && step.type === 'select'
                ? (pos) => (same(pos, step.pos) ? next() : setMistake('preview'))
                : undefined
            }
            moveTo={guide && step.type === 'move' ? next : undefined}
            buildWall={guide && dirs ? (_, dir) => chooseWall(dir) : undefined}
          >
            {chapter === 'corner' && step.type !== 'count' && !reviewing && (
              <span className="corner-goal" aria-hidden="true" />
            )}
            {reply && !reviewing && <ReplayMarks key={index} side="B" trail={[reply]} />}
            {gap && (
              <svg className="open-gap" viewBox="0 0 700 700" aria-hidden="true">
                <path d={gap} stroke="var(--mark)" strokeWidth="18" />
                <path d={gap} stroke="var(--goal)" strokeWidth="10" strokeDasharray="12 10" />
              </svg>
            )}
            {reviewing &&
              step.type === 'select' &&
              Array.from(position.legal, (key) => {
                const [x, y] = key.split(',').map(Number)
                return (
                  <span
                    key={key}
                    aria-hidden="true"
                    className="lesson-dot"
                    style={{
                      left: ((x + 0.5) / BOARD_SIZE) * 100 + '%',
                      top: ((y + 0.5) / BOARD_SIZE) * 100 + '%',
                    }}
                  />
                )
              })}
          </Board>
        </div>
        <div className="controls">
          {reviewing ? (
            <button type="button" className="finish" onClick={() => go(index)}>
              {t('lesson.retry')}
            </button>
          ) : dirs ? (
            <WallChoices dirs={dirs} choose={chooseWall} />
          ) : null}
          {step.type === 'count' && (
            <div className="lesson-answers">
              {[1, 3, 4].map((n) => (
                <button
                  type="button"
                  key={n}
                  data-missed={n === mistake || undefined}
                  onClick={() => (n === score.R ? next() : setMistake(n))}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          {(step.type === 'done' || step.type === 'skip') && (
            <button type="button" className="finish" onClick={step.type === 'skip' ? next : exit}>
              {step.type === 'skip' ? t('lesson.pause.skip') : t('lesson.play')}
            </button>
          )}
          <div className="lesson-links">
            <button
              type="button"
              disabled={!index}
              onClick={() => go(reviewing ? index : index - 1)}
            >
              ← {t('lesson.prev')}
            </button>
            <button type="button" disabled={!index} onClick={() => go(0)}>
              ↻ {t('lesson.restart')}
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
