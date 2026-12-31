import { useLayoutEffect, useRef } from 'react'

// One extra entry belongs to the active match. Reuse it after a cancelled
// Back, and consume it on explicit exit so Home doesn't trap the next Back.
export function useMatchHistory(finished: boolean, confirm: () => void, home: () => void) {
  const leaving = useRef(false)
  useLayoutEffect(() => {
    const url = location.href
    const guard = () => history.pushState({ ...history.state, wallGoMatch: true }, '', url)
    if (history.state?.wallGoPanel === 'setup') {
      history.replaceState({ ...history.state, wallGoPanel: undefined, wallGoMatch: true }, '', url)
    } else if (!history.state?.wallGoMatch) guard()

    function back() {
      if (history.state?.wallGoMatch) return
      // The language may have changed in the current match.
      history.replaceState(history.state, '', url)
      if (leaving.current) return home()
      const modal = document.querySelector('dialog[open]')
      const language = document.querySelector<HTMLButtonElement>(
        'header button[aria-expanded="true"]',
      )
      if (finished && !modal && !language) {
        home()
        return
      }
      guard()
      if (modal) modal.dispatchEvent(new Event('cancel', { cancelable: true }))
      else if (language) language.click()
      else confirm()
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [finished, confirm, home])

  return () => {
    if (leaving.current) return
    leaving.current = true
    if (history.state?.wallGoMatch) history.back()
    else home()
  }
}
