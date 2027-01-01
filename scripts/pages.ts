import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import GameModeMenu from '../src/components/ui/GameModeMenu'
import RuleSteps from '../src/components/ui/RuleSteps'
import RulesPage from '../src/components/RulesPage'
import { Artwork } from '../src/components/Board/Artwork'
import { boardStyles } from '../src/lib/boardStyles'
import { showcase } from '../src/utils/showcase'
import { ruleCopy } from '../src/ruleCopy'
import { directory, languages, localize, origin, type Language } from '../src/site'

// Workers Static Assets and the Docker image serve the same files without a router.
const template = readFileSync('dist/index.html', 'utf8')
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'))
const startup = readFileSync('scripts/startup.js', 'utf8')
const urls: string[] = []
const append = (parent: HTMLElement, tag: string, text = '') => {
  const node = parent.ownerDocument.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}

// The first visit uses the inline classic SVG. Only returning players with a
// different saved theme need a matching preview before React takes over.
const previews =
  boardStyles
    .map((style) => {
      const file = 'assets/preview-' + style + '.svg'
      writeFileSync(
        'dist/' + file,
        renderToStaticMarkup(createElement(Artwork, { style, board: showcase.board })),
      )
      if (style === 'classic') return ''
      return (
        'html[data-loading][data-theme="' +
        style +
        '"] .demo-position{background:center/contain no-repeat url(./' +
        file +
        ')}'
      )
    })
    .join('') +
  'html[data-loading][data-theme]:not([data-theme="classic"]) .demo-position svg{visibility:hidden}'

async function renderHome(doc: Document, lang: Language) {
  const { menu, seo, rule } = lang.translation
  const root = doc.getElementById('root')!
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
      }),
    ),
  )
  doc.documentElement.setAttribute('data-loading', '')
  append(doc.head, 'style', previews)
  const status = append(doc.body, 'div')
  status.id = 'startup'
  status.hidden = true
  status.setAttribute('role', 'status')
  append(status, 'span', seo.loading)
  const retry = append(status, 'a', seo.failed + ' · ' + seo.retry)
  retry.hidden = true
  retry.setAttribute('href', './' + directory(lang))
  append(doc.body, 'script', startup)

  const fallbackContent = append(root.querySelector('main')!, 'noscript')
  // A global display:contents on noscript exposes raw HTML when JS is slow.
  append(
    fallbackContent,
    'style',
    '.start-grid noscript {display:contents} .welcome header, .welcome .modes, .welcome .demo-bar {display:none} .start-grid {padding-top:2rem}',
  )
  const main = append(fallbackContent, 'section')
  main.className = 'static-start'
  append(main, 'p', seo.description)
  append(main, 'p', seo.enable)
  const rules = append(main, 'details')
  append(rules, 'summary', menu.rule)
  const steps = append(rules, 'div')
  steps.className = 'guide-steps'
  steps.innerHTML = renderToStaticMarkup(createElement(RuleSteps, { language: lang }))
  append(main, 'a', rule.title + ' →').setAttribute('href', './' + directory(lang) + 'rules/')
  const nav = append(main, 'nav')
  for (const language of languages) {
    const a = doc.createElement('a')
    a.href = './' + directory(language)
    a.lang = language.code
    a.textContent = language.label
    nav.append(a)
  }
}

for (const lang of languages) {
  for (const route of ['', 'rules/']) {
    const folder = 'dist/' + directory(lang) + route
    const dom = new JSDOM(template)
    const doc = dom.window.document
    const depth = Number(!!directory(lang)) + Number(!!route)
    doc.querySelector('base')!.href = '../'.repeat(depth) || './'
    localize(doc, lang, route ? ruleCopy[lang.code] : undefined)
    if (route) {
      // Reuse the site's CSS and shared dependencies without starting the game or AI.
      doc
        .querySelector('script[type="module"]')!
        .setAttribute('src', './' + manifest['src/guide.tsx'].file)
      doc.getElementById('root')!.innerHTML = renderToStaticMarkup(
        createElement(RulesPage, { language: lang }),
      )
    } else await renderHome(doc, lang)
    for (const language of languages) {
      const link = doc.createElement('link')
      link.rel = 'alternate'
      link.hreflang = language.code
      link.href = origin + directory(language) + route
      doc.head.append(link)
    }
    const fallback = doc.createElement('link')
    fallback.rel = 'alternate'
    fallback.hreflang = 'x-default'
    fallback.href = origin + route
    doc.head.append(fallback)
    urls.push(origin + directory(lang) + route)
    mkdirSync(folder, { recursive: true })
    writeFileSync(folder + 'index.html', dom.serialize())
  }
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
