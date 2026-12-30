import { useRef, type MouseEvent, type TouchEvent } from 'react'
import type { Pos } from '@/lib/types'

// Touch browsers can redirect a tap to the smaller wall button, even outside
// its bounding box. Keep the finger's original position until the native click.
// A scroll or cancelled touch never plays a move.
export function useTouchMove(moveTo?: (pos: Pos) => void) {
  const intended = useRef<HTMLButtonElement | null>(null)

  function onTouchStartCapture(event: TouchEvent<HTMLDivElement>) {
    intended.current = null
    if (!moveTo || event.touches.length !== 1) return
    const { clientX: x, clientY: y } = event.touches[0]
    for (const button of event.currentTarget.querySelectorAll<HTMLButtonElement>('.move-target')) {
      const box = button.getBoundingClientRect()
      // Leave the visible wall stroke itself available for a direct build.
      const edge = Math.max(3, box.width * 0.06)
      if (
        x > box.left + edge &&
        x < box.right - edge &&
        y > box.top + edge &&
        y < box.bottom - edge
      ) {
        intended.current = button
        break
      }
    }
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    const target = intended.current
    intended.current = null
    if (!target || !event.detail || !(event.target as Element).closest('.wall-target')) return
    // Do not redirect a stale tap to another turn or to a replaced board.
    event.stopPropagation()
    if (event.currentTarget.contains(target)) target.click()
  }

  function clear() {
    intended.current = null
  }

  return {
    onTouchStartCapture,
    onTouchCancelCapture: clear,
    onPointerDownCapture: clear,
    onClickCapture,
  }
}
