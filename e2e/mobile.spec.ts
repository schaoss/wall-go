import { startLocal } from './start'
import { expect, test, type Page } from '@playwright/test'

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ body: '' }))
  await page.addInitScript(() => localStorage.setItem('wallgo.pauseDemo', 'true'))
})
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function play(page: Page) {
  await page.goto('/')
  await startLocal(page, 'tap')
  for (const cell of ['0-0', '6-0', '6-6', '0-6'])
    await page
      .getByTestId('cell-' + cell)
      .locator('button')
      .tap()
  await btn(page, 'Red B6').tap()
}

test('touches inside a legal move beat overlapping wall hit areas, with direct walls still available', async ({
  page,
}) => {
  for (const [width, height] of [
    [568, 320],
    [320, 568],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await play(page)
    if (width === 390) {
      for (const button of await page.locator('.wall-target').all()) {
        const rect = (await button.boundingBox())!
        expect(Math.min(rect.height, rect.width)).toBeGreaterThanOrEqual(24)
      }
    }
    for (const [dest, dx, dy] of [
      ['C6', -1, 0],
      ['A6', 1, 0],
      ['B7', 0, 1],
      ['B5', 0, -1],
    ] as const) {
      const rect = (await btn(page, 'Move to ' + dest).boundingBox())!
      await page.touchscreen.tap(
        Math.round(rect.x + rect.width / 2 + dx * (rect.width / 2 - 5)),
        Math.round(rect.y + rect.height / 2 + dy * (rect.height / 2 - 5)),
      )
      await expect(page.locator('.stone[aria-pressed=true]')).toHaveAttribute(
        'aria-label',
        'Red ' + dest,
      )
      await expect(page.locator('.wall')).toHaveCount(0)
      await btn(page, 'Undo').tap()
      await expect(btn(page, 'Red B6')).toHaveAttribute('aria-pressed', 'true')
    }
    await btn(page, 'Build right wall at B6').tap()
    await expect(page.locator('.wall')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText('Blue to play')
    await btn(page, 'Menu').tap()
    await btn(page, 'Discard game').tap()
    await expect(page.locator('.modes')).toBeVisible()
    await expect(page.locator('.resume')).toHaveCount(0)
  }
})

test('Back closes overlays first, preserves moves, keeps a single exit guard, and releases it at home', async ({
  page,
}) => {
  await page.clock.install()
  await page.goto('/rules/')
  await play(page)
  await page.clock.fastForward(30000)
  await btn(page, 'Move to C6').tap()
  const before = await page.evaluate(() => history.length)
  await btn(page, 'Board style').tap()
  await page.goBack()
  await expect(page.locator('dialog')).toHaveCount(0)
  await btn(page, 'Game Rules').tap()
  await page.goBack()
  await expect(page.locator('dialog')).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('.confirm-dialog [role=timer]')).toContainText(
    /Red to play.*(0:[45]|1:00)/,
  )
  await btn(page, 'Cancel').tap()
  await expect(btn(page, 'Red C6')).toHaveAttribute('aria-pressed', 'true')
  await expect(btn(page, 'Red C6')).toBeDisabled()
  await expect(page.getByTestId('countdown')).toHaveText(/^(0:[45]|1:00)/)
  await btn(page, 'Change language').tap()
  await page.getByRole('link', { name: '繁體中文' }).tap()
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveURL('/zh-Hant/')
  expect(await page.evaluate(() => history.length)).toEqual(before)
  await btn(page, '放棄對局').tap()
  await expect(page.locator('.mode.new-game')).toBeVisible()
  await expect(page).toHaveURL('/zh-Hant/')
  await page.goBack()
  await expect(page).toHaveURL('/rules/')
})

test('an expired turn discloses the automatic wall in the exit dialog and on return', async ({
  page,
}) => {
  await page.clock.install()
  await play(page)
  await btn(page, 'Move to C6').tap()
  await btn(page, 'Menu').tap()
  await expect(page.getByRole('dialog').getByRole('timer')).toContainText('Red to play')
  await page.clock.fastForward(92000)
  const info = page.locator('.confirm-dialog .timeout-note')
  await expect(info).toContainText(/Red.*C6.*[↑↓→←]/)
  const note = await info.innerText()
  await expect(page.getByRole('dialog').getByRole('timer')).toContainText('Blue to play')
  await btn(page, 'Cancel').tap()
  await expect(page.locator('.status .timeout-note')).toHaveText(note)
  await expect(page.locator('.wall')).toHaveCount(1)
  await page.locator('.stone:enabled').first().tap()
  await expect(page.locator('.timeout-note')).toHaveCount(0)
})

test('full board transitions preserve the position and fall back without the API', async ({
  page,
}) => {
  await play(page)
  await btn(page, 'Board style').tap()
  await btn(page, 'The Chamber').tap()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'chamber')
  await expect(page.locator('html')).not.toHaveAttribute('data-switching', '')
  await expect(btn(page, 'Red B6')).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() =>
    Object.defineProperty(document, 'startViewTransition', { value: undefined }),
  )
  await btn(page, 'Toggle theme').tap()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await btn(page, 'Board style').tap()
  await btn(page, 'Night Play').tap()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night')
  await btn(page, 'Red B6').tap()
  await expect(page.locator('.move-target')).toHaveCount(0)
  await expect(page.locator('.wall')).toHaveCount(0)
})

test('Back closes the picker before setup, resumes a lesson and leaves the menu normally', async ({
  page,
}) => {
  await page.goto('/rules/')
  await page.goto('/')
  await page.locator('.mode.new-game').tap()
  await btn(page, 'Board style').tap()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.options [data-seat=B] .ai-toggle')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.mode.new-game')).toBeFocused()
  await page.locator('.learn').tap()
  await page.getByRole('button', { name: /Place a stone .* D6/ }).tap()
  await page.getByRole('button', { name: 'Red D6' }).tap()
  await page.goBack()
  await expect(page.locator('.learn')).toBeVisible()
  await page.locator('.learn').tap()
  await expect(page.getByRole('heading')).toHaveText('Move two squares')
  await page.goBack()
  await expect(page.locator('.learn')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/rules/')
  await page.locator('.guide-intro a').tap()
  await expect(page.getByRole('heading')).toHaveText('Move two squares')
  await page.goBack()
  await expect(page).toHaveURL('/rules/')
})

test('entering an AI game consumes the setup entry', async ({ page }) => {
  await page.goto('/rules/')
  await page.goto('/')
  await page.locator('.mode.new-game').tap()
  await btn(page, 'Start game').tap()
  await page.goBack()
  await btn(page, 'Discard game').tap()
  await expect(page.locator('.mode.new-game')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/rules/')
})
