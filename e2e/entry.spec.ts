import { expect, test } from '@playwright/test'
import { languages, directory, origin } from '../src/site'
import { ruleCopy } from '../src/ruleCopy'

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ body: '' }))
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
      await expect(page.locator('.guide-score')).toContainText(ruleCopy[lang.code].points)
      await expect(page.locator('.guide-faq h3')).toHaveCount(3)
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
  const events = () =>
    page.evaluate(() =>
      (window as unknown as { dataLayer: string[][] }).dataLayer
        .filter((row) => row[0] === 'event')
        .map((row) => row[1]),
    )
  await page.goto('/zh-Hant/')
  await page.locator('.rules-link').tap()
  await expect(page).toHaveURL('/zh-Hant/rules/')
  await page.locator('.guide-actions a').first().tap()
  await expect(page.locator('.lesson')).toBeVisible()
  await expect(page).toHaveURL('/zh-Hant/')
  await expect.poll(events).toEqual(['rules_cta', 'tutorial_start'])
  await page.goto('/rules/')
  await page.locator('.guide-actions a').last().tap()
  await expect(page.locator('.mode.pvp')).toContainText('2 Players')
  await expect(page).toHaveURL('/')
  await page.locator('.mode.pvp').tap()
  await expect.poll(events).toEqual(['rules_cta', 'game_start'])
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
  await expect(page.locator('.options select')).toBeVisible()
  await expect(page.locator('#startup')).toHaveCount(0)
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
