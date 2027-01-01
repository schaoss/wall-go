import { expect, test } from '@playwright/test'
import { languages, directory, origin, shareImage } from '../src/site'
import { ruleCopy } from '../src/ruleCopy'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ body: '' }))
})

test('the local rules note and menu actions fit on a small phone in each language', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const lang of languages) {
    await page.goto('/' + directory(lang))
    const note = page.locator('#multiplayer-note')
    await expect(note).toHaveText(lang.translation.multi.note)
    await expect(note).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.home-links')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
})

test('rules are readable and linked in all languages without scripts', async ({
  browser,
  baseURL,
  request,
}) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  })
  const xml = await (await request.get('/sitemap.xml')).text()
  try {
    for (const lang of languages) {
      const path = directory(lang) + 'rules/'
      const url = origin + path
      await page.goto('/' + directory(lang))
      await page.locator('.static-start > a').click()
      await expect(page).toHaveURL('/' + path)
      await expect(page.locator('h1')).toHaveText(ruleCopy[lang.code].heading)
      const { multi } = lang.translation
      await expect(page.locator('.rule-comparison p')).toHaveText([multi.duelNote, multi.note])
      for (const count of [3, 4]) {
        const variant = page.locator('.variant-guide').nth(count - 3)
        await expect(variant.locator('summary small')).toHaveCount(count === 4 ? 1 : 0)
        await variant.locator('summary').click()
        await expect(variant.locator('.setup-order li')).toHaveCount(count)
        await expect(variant.locator('.break-legend')).toHaveText(multi.breakRule)
        await variant.locator('summary').click()
      }
      await expect(page.locator('.guide-score')).toContainText(ruleCopy[lang.code].points)
      await expect(page.locator('.guide-faq h3')).toHaveCount(4)
      await expect(page.locator('a[data-guide-link]')).toHaveCount(4)
      await expect(page.locator('a[href*="ko-fi.com"]')).toHaveCount(0)
      await expect(page.locator('footer a')).toHaveCount(2)
      await expect(page.locator('footer .signature a')).toHaveAttribute(
        'href',
        'https://garyc.fyi/',
      )
      const image = shareImage(lang, true)
      const png = await (await request.get('/' + image)).body()
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
      for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]'])
        await expect(page.locator(selector)).toHaveAttribute('content', origin + image)
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
        'content',
        ruleCopy[lang.code].alt,
      )
      const json = await page.locator('script[type="application/ld+json"]').textContent()
      expect(JSON.parse(json!)).toMatchObject({
        url,
        inLanguage: lang.code,
        headline: ruleCopy[lang.code].heading,
        author: { '@id': origin + '#author', url: 'https://garyc.fyi/' },
        isAccessibleForFree: true,
        image: origin + image,
        '@type': 'WebPage',
        '@id': url + '#webpage',
        primaryImageOfPage: { url: origin + image, caption: ruleCopy[lang.code].alt },
        about: { '@type': 'VideoGame', '@id': origin + '#game' },
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { position: 1, name: 'Wall Go', item: origin + directory(lang) },
            { position: 2, name: lang.translation.rule.title, item: url },
          ],
        },
      })
      await expect(page.locator('.guide-steps .rule-diagram')).toHaveCount(4)
      // The guide only enhances the header. The article and locale links work without JS.
      await expect(page.locator('script[type=module]')).toHaveAttribute('src', /assets\/guide-/)
      await page.locator('header summary').click()
      await expect(page.locator('header .language-list')).toBeVisible()
      await expect(page.locator('header [aria-current=page]')).toHaveAttribute('lang', lang.code)
      await expect(page.locator('header .language-list a')).toHaveCount(languages.length)
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url)
      await expect(page.locator('meta[name=description]')).toHaveAttribute(
        'content',
        ruleCopy[lang.code].description,
      )
      await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute(
        'href',
        origin + 'rules/',
      )
      for (const alt of languages) {
        await expect(page.locator('header a[hreflang="' + alt.code + '"]')).toHaveAttribute(
          'href',
          './' + directory(alt) + 'rules/',
        )
        await expect(page.locator('link[hreflang="' + alt.code + '"]')).toHaveAttribute(
          'href',
          origin + directory(alt) + 'rules/',
        )
      }
      expect(xml).toContain('<loc>' + url + '</loc>')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      )
    }
  } finally {
    await page.close()
  }
})

test('the guide shares the home controls and keeps settings across languages', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto('/')
  const tools = page.locator('header button.tool')
  const positions = () =>
    tools.evaluateAll((buttons) =>
      buttons.map((button) => {
        const { x, y } = button.getBoundingClientRect()
        return [button.getAttribute('aria-label'), x, y]
      }),
    )
  await expect(tools).toHaveCount(3)
  const home = await positions()
  await page.locator('.rules-link').tap()
  await expect(page).toHaveURL('/rules/')
  await expect(tools).toHaveCount(3)
  expect(await positions()).toEqual(home)
  await page.getByRole('button', { name: 'Board style' }).tap()
  await page.getByRole('button', { name: 'The Chamber' }).tap()
  await page.getByRole('button', { name: 'Toggle theme' }).tap()
  const expectTheme = async () => {
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'chamber')
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#0a1e1b')
  }
  await expectTheme()
  await page.getByRole('button', { name: 'Change language' }).tap()
  await page.getByRole('link', { name: '繁體中文' }).tap()
  await expect(page).toHaveURL('/zh-Hant/rules/')
  await expect(page.locator('h1')).toHaveText(ruleCopy['zh-Hant'].heading)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    origin + 'zh-Hant/rules/',
  )
  await expect(page.getByRole('button', { name: '切換顯示模式' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expectTheme()
  await page.getByRole('link', { name: /Wall Go · 回到首頁/ }).tap()
  await expect(page).toHaveURL('/zh-Hant/')
  await expect(page.locator('.mode.pvp')).toContainText('雙人對戰')
  await expectTheme()
})

test('the guide keeps an early language menu open and refreshes restored preferences', async ({
  page,
}) => {
  let resume!: () => void
  const suspended = new Promise<void>((resolve) => (resume = resolve))
  await page.route('**/assets/guide-*.js', async (route) => {
    await suspended
    await route.continue()
  })
  await page.goto('/zh-Hant/rules/', { waitUntil: 'commit' })
  await page.locator('header summary').tap()
  await expect(page.locator('header nav')).toBeVisible()
  resume()
  await expect(page.locator('header button[data-start=language]')).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await page.getByRole('link', { name: 'English' }).tap()
  await expect(page).toHaveURL('/rules/')
  await expect(page.getByRole('button', { name: 'Board style' })).toBeVisible()
  await page.evaluate(() => {
    localStorage.setItem('theme', 'dark')
    localStorage.setItem('wallgo.boardStyle', 'ink')
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ink')
  await expect(page.getByRole('button', { name: 'Toggle theme' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.locator('.guide-intro a').tap()
  await expect(page.locator('.lesson')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('the two rule links open the same language and count the intended path only once', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'es'))
  const events: string[] = []
  await page.exposeFunction('recordEvent', (event: string) => events.push(event))
  await page.addInitScript(() => {
    const record = (window as unknown as { recordEvent: (name: string) => void }).recordEvent
    Object.assign(window, {
      gtag: (_: string, name: string, params: Record<string, string>) =>
        record([name, params.action, params.placement].filter(Boolean).join('/')),
    })
  })
  await page.goto('/zh-Hant/')
  await page.locator('.rules-link').tap()
  await expect(page).toHaveURL('/zh-Hant/rules/')
  await page.locator('.guide-actions a').first().tap()
  await expect(page.locator('.lesson')).toBeVisible()
  await expect(page).toHaveURL('/zh-Hant/')
  // Finish each flow explicitly. An exposed function invoked during pagehide
  // can reach Playwright after the next document has started recording.
  await page.locator('.exit-lesson').tap()
  await expect(page.locator('.modes')).toBeVisible()
  await expect
    .poll(() => events)
    .toEqual(['rules_open', 'guide_link_click/tutorial/bottom', 'tutorial_start', 'tutorial_exit'])
  events.length = 0
  await page.goto('/rules/')
  await page.locator('.guide-actions a').last().tap()
  await expect(page.locator('.mode.pvp')).toContainText('2 Players')
  await expect(page).toHaveURL('/')
  await page.locator('.mode.pvp').tap()
  await page.getByRole('button', { name: 'Menu' }).tap()
  await page.getByRole('button', { name: 'Discard game' }).tap()
  await expect(page.locator('.modes')).toBeVisible()
  await expect
    .poll(() => events)
    .toEqual(['guide_link_click/modes/bottom', 'mode_select', 'game_start', 'game_abandon'])
  await page.goto('/rules/')
  events.length = 0
  await page.locator('.home-link').click()
  await expect(page.locator('.modes')).toBeVisible()
  await page.goto('/#rules-play')
  await expect(page.locator('.modes')).toBeVisible()
  expect(events).toEqual(['guide_link_click/home/header'])
})

test('a slow bundle preserves the first tap, hides noscript text and paints saved colors before JS', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'dark')
    localStorage.setItem('wallgo.boardStyle', 'chamber')
  })
  let resume!: () => void
  const suspended = new Promise<void>((resolve) => (resume = resolve))
  await page.route('**/assets/index-*.js', async (r) => {
    await suspended
    await r.continue()
  })
  await page.goto('/zh-Hant/', { waitUntil: 'commit' })
  const start = page.locator('button.mode.ai')
  await expect(start).toBeVisible()
  await expect(page.locator('main noscript')).toBeHidden()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(10, 30, 27)')
  await expect(page.locator('.demo-position')).toHaveCSS('background-image', /preview-chamber/)
  await start.tap()
  await expect(page.locator('#startup')).toBeVisible()
  resume()
  await expect(page.locator('.options [data-seat=B] .ai-toggle')).toBeVisible()
  await expect(page.locator('#startup')).toHaveCount(0)
  await page.locator('.options .back').click()
  await expect(page.locator('.demo-position svg')).toBeVisible()
})

test('failed bundle provides a retry link and the static rules stay accessible', async ({
  page,
}) => {
  await page.route('**/assets/index-*.js', (r) => r.abort(), { times: 1 })
  await page.goto('/zh-Hant/')
  await expect(page.locator('.rules-link')).toHaveAttribute('href', './zh-Hant/rules/')
  const retry = page.locator('#startup a')
  await expect(retry).toBeVisible()
  await retry.tap()
  await expect(page.locator('main noscript')).toHaveCount(0)
  await page.locator('.mode.ai').tap()
  await expect(page.locator('.options')).toBeVisible()
})
