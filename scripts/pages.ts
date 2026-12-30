import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import GameModeMenu from '../src/components/ui/GameModeMenu'
import { directory, languages, localize, origin } from '../src/site'

// GitHub Pages and the Docker image serve the same files without a router.
const template = readFileSync('dist/index.html', 'utf8')
const urls = languages.map((lang) => origin + directory(lang))
for (const lang of languages) {
  const folder = 'dist/' + directory(lang)
  const dom = new JSDOM(template)
  const doc = dom.window.document
  doc.querySelector('base')!.href = directory(lang) ? '../' : './'
  localize(doc, lang)
  const { menu, rule, seo } = lang.translation
  const root = doc.getElementById('root')!
  // Pre-render the same menu so a slow script download doesn't swap out
  // a text-only layout. All interactive state starts in the browser.
  const i18n = createInstance()
  await i18n.init({
    lng: lang.code,
    resources: { [lang.code]: { translation: lang.translation } },
    interpolation: { escapeValue: false },
  })
  const idle = () => {}
  root.innerHTML = renderToStaticMarkup(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(GameModeMenu, {
        dark: false,
        setDark: idle,
        start: idle,
        learn: idle,
        setShowRule: idle,
      }),
    ),
  )
  const append = (parent: HTMLElement, tag: string, text = '') => {
    const node = doc.createElement(tag)
    node.textContent = text
    parent.append(node)
    return node
  }
  const fallbackContent = append(root.querySelector('main')!, 'noscript')
  append(
    fallbackContent,
    'style',
    '.welcome header, .welcome .modes, .welcome .demo-bar {display:none} .start-grid {padding-top:2rem}',
  )
  const main = append(fallbackContent, 'section')
  main.className = 'static-start'
  append(main, 'p', seo.description)
  append(main, 'p', seo.enable)
  const rules = append(main, 'details')
  append(rules, 'summary', menu.rule)
  append(rules, 'p', rule.content)
  const nav = append(main, 'nav')
  for (const [index, language] of languages.entries()) {
    const a = doc.createElement('a')
    a.href = './' + directory(language)
    a.lang = language.code
    a.textContent = language.label
    nav.append(a)
    const link = doc.createElement('link')
    link.rel = 'alternate'
    link.hreflang = language.code
    link.href = urls[index]
    doc.head.append(link)
  }
  const fallback = doc.createElement('link')
  fallback.rel = 'alternate'
  fallback.hreflang = 'x-default'
  fallback.href = origin
  doc.head.append(fallback)
  mkdirSync(folder, { recursive: true })
  writeFileSync(folder + 'index.html', dom.serialize())
}
writeFileSync(
  'dist/sitemap.xml',
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => '  <url><loc>' + url + '</loc></url>'),
    '</urlset>',
    '',
  ].join('\n'),
)
