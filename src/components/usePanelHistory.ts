import { useLayoutEffect, useRef } from 'react'

// A panel opened from the menu owns one entry. Consume it on exit and let
// the match reuse it when the player finishes setup. A tutorial linked from
// the guide already has a natural Back destination.
export function usePanelHistory(
  panel: 'lesson' | 'setup' | 'history',
  open: boolean,
  close: () => void,
  linked = false,
) {
  const closing = useRef(false)
  useLayoutEffect(() => {
    if (!open) return
    closing.current = false
    const url = location.href
    const push = () => history.pushState({ ...history.state, wallGoPanel: panel }, '', url)
    if (linked) return
    if (history.state?.wallGoPanel !== panel) push()
    function back() {
      if (history.state?.wallGoPanel === panel) return
      history.replaceState(history.state, '', url)
      const modal = document.querySelector('dialog[open]')
      const menu = document.querySelector<HTMLButtonElement>(
        'header button[aria-expanded=true], .seat-picker button[aria-expanded=true]',
      )
      if (!closing.current && (modal || menu)) {
        push()
        if (modal) modal.dispatchEvent(new Event('cancel', { cancelable: true }))
        else menu?.click()
        return
      }
      close()
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [panel, open, close, linked])

  return () => {
    if (closing.current) return
    closing.current = true
    if (history.state?.wallGoPanel === panel) history.back()
    else close()
  }
}
