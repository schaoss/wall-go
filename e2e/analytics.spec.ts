import { startLocal } from './start'
import { expect, test } from '@playwright/test'

test('only the production domain loads the Cloudflare beacon', async ({ page, request }) => {
  const html = await (await request.get('/zh-Hant/')).text()
  const beacon = 'https://static.cloudflareinsights.com/beacon.min.js'
  const requests: string[] = []
  await page.route('**/*', (route) => {
    if (route.request().isNavigationRequest())
      return route.fulfill({ contentType: 'text/html', body: html })
    if (route.request().url() === beacon) requests.push(beacon)
    return route.fulfill({ contentType: 'text/javascript', body: '' })
  })
  await page.goto('/zh-Hant/')
  expect(requests).toHaveLength(0)
  await page.goto('https://wallgo.garyc.fyi/zh-Hant/')
  expect(requests).toEqual([beacon])
  await expect(page.locator('script[data-cf-beacon]')).toHaveCount(1)
})

test('the Google tag is opt-in, revocable and limited to the production host', async ({ page }) => {
  const origin = 'https://wallgo.garyc.fyi'
  let tags = 0
  await page.route('https://**/*', async (route) => {
    const target = new URL(route.request().url())
    if (
      target.origin === origin &&
      /^\/(?:rules\/|assets\/[\w.-]+|mark\.svg)?$/.test(target.pathname)
    ) {
      return route.fulfill({
        path: 'dist' + target.pathname + (target.pathname.endsWith('/') ? 'index.html' : ''),
      })
    }
    if (target.host === 'www.googletagmanager.com') tags++
    return route.fulfill({ contentType: 'text/javascript', body: '' })
  })
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('wallgo.analytics', 'yes'))
  await page.reload()
  await expect(page.locator('.mode.new-game')).toBeVisible()
  expect(tags).toBe(0)
  await page.goto(origin + '/rules/')
  await page.locator('.privacy-open').click()
  await expect(page.getByText('Off', { exact: true })).toBeVisible()
  expect(tags).toBe(0)
  await page.locator('[data-privacy=yes]').click()
  await expect.poll(() => tags).toBe(1)
  const eventNames = () =>
    page.evaluate(() =>
      (window as unknown as { dataLayer: string[][] }).dataLayer
        .filter((r) => r[0] === 'event')
        .map((r) => r[1]),
    )
  expect(await eventNames()).toEqual(['page_view'])
  await page.locator('.home-link').click()
  await expect.poll(() => tags).toBe(2)
  await page.locator('.mode.new-game').click()
  await page.locator('.options .back').click()
  await expect(page.locator('.mode.new-game')).toBeVisible()
  expect(await eventNames()).toEqual(['page_view', 'mode_select', 'setup_cancel'])
  await page.locator('.privacy-open').click()
  await page.locator('[data-privacy=no]').click()
  await startLocal(page)
  await page.getByTestId('cell-0-0').locator('button').click()
  expect(await eventNames()).toEqual(['page_view', 'mode_select', 'setup_cancel'])
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-analytics', 'off')
  expect(tags).toBe(2)
})
