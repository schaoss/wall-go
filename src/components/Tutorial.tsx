import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { steps, lessonPositions } from '@/utils/lesson'
import { checkGameEnd } from '@/utils/game'
import Board from './Board/Board'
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
  const [frames] = useState(lessonPositions)
  const [index, setIndex] = useState(0)
  const arena = useRef<HTMLDivElement>(null)
  const step = steps[index]
  const position = frames[index]
  const next = () => setIndex(index + 1)
  const score = checkGameEnd(position.board, position.players)
  useEffect(() => {
    const target = arena.current?.querySelector<HTMLButtonElement>(
      '.board-grid button:enabled,.finish',
    )
    target?.focus({ preventScroll: true })
  }, [index])
  useEffect(() => {
    function leave(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]'))
        exit()
    }
    document.addEventListener('keydown', leave)
    return () => document.removeEventListener('keydown', leave)
  }, [exit])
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
            <strong>{t('lesson.title')}</strong>
            <span>
              {Math.min(steps.length, index + 1)} / {steps.length}
            </span>
          </div>
          <div className="lesson-progress" aria-hidden="true">
            {steps.map((item, i) => (
              <span key={item.name} data-active={i <= index} />
            ))}
          </div>
          <div role="status" aria-atomic="true">
            <h1>{t('lesson.' + (step?.name ?? 'done') + '.title')}</h1>
            <p>{t('lesson.' + (step?.name ?? 'done') + '.body', { score: score.score.R })}</p>
          </div>
        </section>
        <div className="playfield">
          <Board
            position={position}
            guide={step}
            placeStone={step?.type === 'place' ? next : undefined}
            selectStone={step?.type === 'select' ? next : undefined}
            moveTo={step?.type === 'move' ? next : undefined}
            buildWall={step?.type === 'wall' ? next : undefined}
          />
        </div>
        <div className="controls">
          {step?.dir && <WallChoices dirs={[step.dir]} choose={next} />}
          {!step && (
            <button type="button" className="finish" onClick={exit}>
              {t('lesson.play')}
            </button>
          )}
          <div className="lesson-links">
            <button type="button" disabled={!index} onClick={() => setIndex(index - 1)}>
              ← {t('lesson.prev')}
            </button>
            <button type="button" disabled={!index} onClick={() => setIndex(0)}>
              ↻ {t('lesson.restart')}
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
