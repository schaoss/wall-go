import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { directory, languages, localize } from './site'

// The URL always determines the initial language, including English at the root.
// Keep all asset links rooted at the original directory when changing paths.
const base = document.querySelector('base')!
export const isGuide = /\/rules(?:\/(?:index\.html)?)?$/.test(location.pathname)
export const rulesAction =
  location.hash === '#rules-tutorial'
    ? 'tutorial'
    : location.hash === '#new-game'
      ? 'setup'
      : location.hash === '#rules-play'
        ? 'home'
        : null
const current = new URL(
  isGuide && !location.pathname.endsWith('/rules') ? '../' : '.',
  location.href,
)
const explicit = languages.find(
  (lang) => directory(lang) && current.pathname.endsWith('/' + directory(lang)),
)
base.href = new URL(explicit ? '../' : './', current).href
export const language = explicit ?? languages[0]

i18n.on('languageChanged', (code) => {
  if (isGuide) return
  const language = languages.find((lang) => lang.code === code)!
  localize(document, language)
  const path = new URL('./' + directory(language), base.href).pathname
  if (path !== location.pathname)
    history.replaceState(history.state, '', path + location.search + location.hash)
})

i18n.use(initReactI18next).init({
  lng: language.code,
  resources: Object.fromEntries(languages.map(({ code, translation }) => [code, { translation }])),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
