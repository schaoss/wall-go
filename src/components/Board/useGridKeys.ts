import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from 'react'

// Retain the focusable square when a button disappears after a move. The
// separate direction controls remain reachable with Tab on every turn.
export function useGridKeys(enabled: boolean, finished: boolean, cancel?: () => void) {
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Return focus to a resumed selection. A new game starts at A7.
    if (!enabled || finished) return
    const target =
      grid.current?.querySelector<HTMLElement>('.square[aria-selected=true]') ??
      grid.current?.querySelector<HTMLElement>('.square')
    target?.focus({ preventScroll: true })
  }, [enabled, finished])

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const cell = (event.target as Element).closest<HTMLElement>('.square')
    if (!cell) return
    let x = Number(cell.dataset.cellX)
    let y = Number(cell.dataset.cellY)
    switch (event.key) {
      case 'ArrowUp':
        y--
        break
      case 'ArrowDown':
        y++
        break
      case 'ArrowLeft':
        x--
        break
      case 'ArrowRight':
        x++
        break
      case 'Escape':
        if (!cancel) return
        cancel()
        break
      case 'Enter':
      case ' ':
        if (event.target !== cell) return
        if (!event.repeat)
          cell.querySelector<HTMLButtonElement>('button:enabled:not(.wall-target)')?.click()
        break
      default:
        return
    }
    event.preventDefault()
    grid.current
      ?.querySelector<HTMLElement>('[data-cell-x="' + x + '"][data-cell-y="' + y + '"]')
      ?.focus()
  }

  return enabled
    ? {
        ref: grid,
        role: 'grid',
        onKeyDown,
        onFocus: (event: FocusEvent<HTMLDivElement>) => {
          const cell = (event.target as Element).closest<HTMLElement>('.square')
          if (!cell || event.target !== cell || cell.tabIndex === 0) return
          const prev = grid.current?.querySelector<HTMLElement>('.square[tabindex="0"]')
          if (prev) prev.tabIndex = -1
          cell.tabIndex = 0
        },
      }
    : {}
}
