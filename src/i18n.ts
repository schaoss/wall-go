import { readPreference } from './lib/preferences'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { detectLanguage, directory, languages, localize } from './site'

// A shared locale link takes precedence over the previous visitor preference.
// Keep all asset links rooted at the original directory when changing paths.
const base = document.querySelector('base')!
export const isGuide = /\/rules(?:\/(?:index\.html)?)?$/.test(location.pathname)
export const rulesAction =
  location.hash === '#rules-tutorial' ? 'tutorial' : location.hash === '#rules-play' ? 'play' : null
const current = new URL(
  isGuide && !location.pathname.endsWith('/rules') ? '../' : '.',
  location.href,
)
const explicit = languages.find(
  (lang) => directory(lang) && current.pathname.endsWith('/' + directory(lang)),
)
base.href = new URL(explicit ? '../' : './', current).href
const saved = readPreference('i18nextLng')
const lng =
  explicit?.code ??
  (isGuide || rulesAction ? 'en' : detectLanguage([saved || '', ...navigator.languages]))
export const language = languages.find((l) => l.code === lng)!

i18n.on('languageChanged', (code) => {
  if (isGuide) return
  const language = languages.find((lang) => lang.code === code)!
  localize(document, language)
  const path = new URL('./' + directory(language), base.href).pathname
  if (path !== location.pathname)
    history.replaceState(history.state, '', path + location.search + location.hash)
})

i18n.use(initReactI18next).init({
  lng,
  resources: Object.fromEntries(languages.map(({ code, translation }) => [code, { translation }])),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
