import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { LessonMove } from '@/utils/lesson'

const reduce = '(prefers-reduced-motion: reduce)'

// The final board of each turn is already legal. Animate its stone along the
// recorded path, then reveal the new wall. No match action or clock is involved.
function animateMove(container: HTMLElement, { trace: { path, wall } }: LessonMove) {
  const { x, y } = path[path.length - 1]
  const at = (col: number, row: number) => '[data-square="' + col + '-' + row + '"] '
  const animations: Animation[] = []
  if (path.length > 1) {
    const stone = container.querySelector(at(x, y) + '.disc')
    if (stone)
      animations.push(
        stone.animate(
          path.map((p) => ({ transform: `translate(${(p.x - x) * 100}px, ${(p.y - y) * 100}px)` })),
          { duration: 390, easing: 'ease-in-out' },
        ),
      )
  }
  const edge = at(x + Number(wall === 'right'), y + Number(wall === 'bottom'))
  const line = container.querySelector(
    edge + '.wall.' + (wall === 'top' || wall === 'bottom' ? 'top' : 'left'),
  )
  if (line)
    animations.push(
      line.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: path.length > 1 ? 390 : 90,
        duration: 160,
        fill: 'backwards',
      }),
    )
  return () => animations.forEach((a) => a.cancel())
}

export function useLessonPlayback(
  arena: RefObject<HTMLDivElement | null>,
  moves: LessonMove[] | undefined,
  onEnd: () => void,
) {
  const [cursor, setCursor] = useState<number>()
  const active = cursor === undefined ? undefined : moves?.[cursor]
  const done = useRef(onEnd)
  useLayoutEffect(() => {
    done.current = onEnd
  })
  useLayoutEffect(() => {
    if (active && arena.current && !window.matchMedia(reduce).matches)
      return animateMove(arena.current, active)
  }, [active, arena])
  useEffect(() => {
    if (cursor === undefined || !moves) return
    const media = window.matchMedia(reduce)
    const finish = () => done.current()
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open], .tool[aria-expanded="true"]'))
        return
      if (cursor + 1 === moves.length) finish()
      else setCursor(cursor + 1)
    }, 1250)
    media.addEventListener('change', finish)
    return () => {
      window.clearInterval(timer)
      media.removeEventListener('change', finish)
    }
  }, [cursor, moves])
  return {
    active,
    number: (cursor ?? -1) + 1,
    start: () => (window.matchMedia(reduce).matches ? onEnd() : setCursor(0)),
    stop: () => setCursor(undefined),
  }
}
