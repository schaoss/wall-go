import { startLocal } from './start'
import { expect, test } from '@playwright/test'
import { directory, languages, origin, shareImage } from '../src/site'

test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ body: '' }))
})

test('six indexable language pages work without client scripts', async ({
  browser,
  request,
  baseURL,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  try {
    for (const language of languages) {
      const path = '/' + directory(language)
      const url = origin + directory(language)
      const result = await page.goto(path)
      expect(result?.status()).toBe(200)
      expect(sitemap).toContain('<loc>' + url + '</loc>')
      const { seo, menu, rule } = language.translation
      await expect(page.locator('html')).toHaveAttribute('lang', language.code)
      await expect(page).toHaveTitle(seo.title)
      await expect(page.locator('meta[name=description]')).toHaveAttribute(
        'content',
        seo.description,
      )
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url)
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', seo.title)
      await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', seo.title)
      await expect(page.locator('link[rel=alternate]')).toHaveCount(languages.length + 1)
      await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute('href', origin)
      for (const other of languages)
        await expect(page.locator('link[hreflang="' + other.code + '"]')).toHaveAttribute(
          'href',
          origin + directory(other),
        )
      for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
        await expect(page.locator(selector)).toHaveAttribute(
          'content',
          origin + shareImage(language),
        )
      }
      const card = await request.get('/' + shareImage(language))
      const json = await page.locator('script[type="application/ld+json"]').textContent()
      const data = JSON.parse(json!)
      expect(data).toMatchObject({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': url + '#webpage',
        url,
        inLanguage: language.code,
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: origin + shareImage(language),
          width: { '@type': 'QuantitativeValue', value: 1200, unitText: 'px' },
          height: { '@type': 'QuantitativeValue', value: 630, unitText: 'px' },
          caption: seo.alt,
        },
        isPartOf: {
          '@type': 'WebSite',
          '@id': origin + '#site',
          author: { '@id': origin + '#author', url: 'https://garyc.fyi/' },
        },
        mainEntity: {
          '@type': 'VideoGame',
          '@id': origin + '#game',
          name: 'Wall Go',
          creator: { '@id': origin + '#author' },
          applicationCategory: 'GameApplication',
          genre: ['Board game', 'Strategy'],
          gamePlatform: 'Web browser',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, url },
          softwareHelp: {
            '@type': 'WebPage',
            '@id': url + 'rules/#webpage',
            url: url + 'rules/',
            inLanguage: language.code,
          },
          numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 },
          description: seo.description,
          playMode: ['https://schema.org/SinglePlayer', 'https://schema.org/MultiPlayer'],
          inLanguage: languages.map(({ code }) => code),
        },
      })
      if (language.code === 'en') expect(data.mainEntity).not.toHaveProperty('alternateName')
      else expect(menu.title).toBe('Wall Go · ' + data.mainEntity.alternateName)
      await expect(page.locator('a[href*="ko-fi.com"]')).toHaveCount(0)
      expect(card.status()).toBe(200)
      const png = await card.body()
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
      await expect(page.locator('.demo-position svg.board-art')).toBeVisible()
      await expect(page.locator('.demo-bar')).toBeHidden()
      await expect(page.locator('h1')).toHaveText(menu.title)
      await expect(page.locator('main')).toContainText(menu.intro)
      for (const text of [
        rule.opening,
        rule.duelSetup,
        rule.groupSetup,
        rule.movement,
        rule.fixed,
        rule.timer,
        rule.scoring,
        rule.forced,
        language.translation.multi.breakRule,
      ]) {
        await expect(page.locator('details')).toContainText(text)
      }
      await expect(page.locator('.static-start nav a')).toHaveCount(languages.length)
      const footer = page.getByRole('contentinfo')
      await expect(footer.getByRole('link')).toHaveCount(2)
      await expect(footer.locator('.signature')).toContainText(/Made with\s*by\s*Gary/)
      await expect(footer.getByRole('img', { name: 'love' })).toBeVisible()
      await expect(footer.getByRole('link', { name: 'Gary', exact: true })).toHaveAttribute(
        'href',
        'https://garyc.fyi/',
      )
      await expect(footer.getByRole('link', { name: 'Wall Go · GitHub' })).toHaveAttribute(
        'href',
        'https://github.com/schaoss/wall-go',
      )
    }
  } finally {
    await page.close()
  }
})

test('the root offers a language shortcut without changing its URL or metadata', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    locale: 'zh-TW',
    viewport: { width: 320, height: 568 },
  })
  try {
    await page.goto('/?source=check#play')
    const suggestion = page.locator('.language-suggestion')
    await expect(suggestion).toHaveText('繁體中文')
    await expect(page).toHaveURL('/?source=check#play')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin)
    const json = page.locator('script[type="application/ld+json"]')
    expect(JSON.parse((await json.textContent())!)).toMatchObject({ url: origin, inLanguage: 'en' })
    await suggestion.click()
    await expect(page).toHaveURL('/zh-Hant/?source=check#play')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
    await expect(suggestion).toHaveCount(0)
    expect(await page.evaluate(() => localStorage.getItem('i18nextLng'))).toBe('zh-Hant')
    await page.goto('/ja/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
    await expect(suggestion).toHaveCount(0)
    await page.locator('header [data-start=language]').click()
    await page.getByRole('link', { name: 'English' }).click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(suggestion).toHaveCount(0)
  } finally {
    await page.close()
  }
})

test('a saved language takes priority in the shortcut and fits beside the controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  for (const lang of languages.filter((l) => l.code !== 'en')) {
    await page.evaluate((code) => localStorage.setItem('i18nextLng', code), lang.code)
    await page.goto('/')
    const suggestion = page.locator('.language-suggestion')
    await expect(suggestion).toHaveText(lang.label)
    await expect(suggestion).toBeInViewport({ ratio: 1 })
    await expect(page.locator('header [data-start=language]')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.home-links')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
})

test('locale links override a saved preference and switching keeps the same turn', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'ko'))
  await page.goto('/zh-Hant/?utm_source=check#play')
  await startLocal(page)
  await page.clock.install()
  await page.getByTestId('cell-0-0').locator('button').click()
  await page.getByTestId('cell-1-0').locator('button').click()
  await expect(page.getByTestId('instruction')).toContainText('藍方再放')
  await expect(page.locator('.status')).toContainText('3/4')
  await page.clock.fastForward(40000)
  await page.getByRole('button', { name: '切換語言' }).click()
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL('/?utm_source=check#play')
  const json = await page.locator('script[type="application/ld+json"]').textContent()
  expect(JSON.parse(json!)).toMatchObject({
    url: origin,
    inLanguage: 'en',
    mainEntity: {
      '@id': origin + '#game',
      image: origin + 'share.png',
      offers: { url: origin },
      softwareHelp: { '@id': origin + 'rules/#webpage', inLanguage: 'en' },
    },
  })
  await expect(page.getByTestId('countdown')).toHaveText(/^0:[45]\d$/)
  await expect(page.getByTestId('instruction')).toContainText('Blue places a second stone')
  await expect(page.locator('[data-cell-x] button.rounded-full')).toHaveCount(6)
  await expect(page.locator('meta[name=description]')).toHaveCount(1)
  await expect(page.locator('meta[name=viewport]')).toHaveCount(1)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    languages[0].translation.seo.title,
  )
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin)
})

for (const [width, height] of [
  [568, 320],
  [844, 390],
]) {
  test('landscape AI choices and board fit at ' + width + '×' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/zh-Hant/')
    await page.getByRole('button', { name: /開新對局/ }).click()
    await expect(page.locator('[data-seat=B] .ai-toggle')).toBeInViewport({ ratio: 1 })
    for (const name of ['開始對戰', '隨機先後手開局', '交換座位'])
      await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await page.getByRole('button', { name: '開始對戰' }).click()
    await expect(page.getByTestId('board-container')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: '遊戲規則' })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}

test('site styles reach the header, typography, surface and scrollable rulebook', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.goto('/')
  const tools = page.locator('.welcome header .tool')
  await expect(tools).toHaveCount(3)
  await expect(tools).toHaveText(['', '', ''])
  for (const tool of await tools.all()) {
    expect(await tool.getAttribute('aria-label')).toBeTruthy()
    expect(await tool.getAttribute('title')).toBe(await tool.getAttribute('aria-label'))
  }
  const papers = new Set<string>()
  const fonts = new Set<string>()
  for (const [name, style] of [
    ['Classic', 'classic'],
    ['The Chamber', 'chamber'],
    ['Ink on Paper', 'ink'],
    ['Night Play', 'night'],
  ]) {
    await page.getByRole('button', { name: 'Board style' }).click()
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', style)
    const { paper, font, color } = await page.evaluate(() => ({
      paper: getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),
      font: getComputedStyle(document.querySelector('h1')!).fontFamily,
      color: getComputedStyle(document.querySelector('.welcome')!).backgroundColor,
    }))
    papers.add(paper)
    fonts.add(font)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', paper)
    await page.getByRole('link', { name: 'Game Rules' }).click()
    await expect(page.locator('.guide')).toHaveCSS('background-color', color)
    await expect(page.locator('.rule-diagram')).toHaveCount(4)
    await page.goBack()
    await startLocal(page)
    await page.getByRole('button', { name: 'Game Rules' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveCSS('background-color', color)
    await expect(dialog.locator('h3')).toHaveCount(4)
    await expect(dialog.locator('.rule-diagram')).toHaveCount(4)
    await expect(dialog).toHaveCSS('animation-name', 'none')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('button', { name: 'Discard game' }).click()
    await expect(page.locator('.welcome')).toBeVisible()
  }
  expect(papers.size).toBe(4)
  expect(fonts.size).toBe(4)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.reload()
  await startLocal(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await page.getByRole('button', { name: 'Game Rules' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('region').evaluate((el) => (el.scrollTop = el.scrollHeight))
  await expect(dialog.locator('p').last()).toBeInViewport()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 })
})
