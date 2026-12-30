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
