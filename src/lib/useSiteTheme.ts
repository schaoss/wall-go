import { useLayoutEffect, useState } from 'react'
import { readPreference, writePreference } from './preferences'
import { savedBoardStyle, useBoardStyle } from './boardStyles'

export function useSiteTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = readPreference('theme')
      if (stored === 'dark') return true
      if (stored === 'light') return false
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  const style = useBoardStyle((s) => s.style)
  // Back and Forward can restore the earlier document without remounting React.
  useLayoutEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (!event.persisted) return
      const theme = readPreference('theme')
      if (theme === 'dark' || theme === 'light') setDark(theme === 'dark')
      const style = savedBoardStyle()
      if (style) useBoardStyle.setState({ style })
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = style
    root.classList.toggle('dark', dark)
    const paper = getComputedStyle(root).getPropertyValue('--paper').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper)
  }, [style, dark])
  useLayoutEffect(() => {
    writePreference('theme', dark ? 'dark' : 'light')
  }, [dark])

  return { dark, setDark }
}
