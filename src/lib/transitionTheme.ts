import { flushSync } from 'react-dom'

let current: ViewTransition | undefined

export function transitionTheme(change: () => void, dismiss?: () => void) {
  if (dismiss) flushSync(dismiss)
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  current?.skipTransition()
  const root = document.documentElement
  const transition = document.startViewTransition(() => {
    root.dataset.switching = ''
    flushSync(change)
  })
  current = transition
  transition.ready.catch(() => {})
  transition.finished.finally(() => {
    if (current === transition) {
      delete root.dataset.switching
      current = undefined
    }
  })
}
