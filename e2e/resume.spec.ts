import { expect, test, type Page } from '@playwright/test'
import { spyEvents } from './metrics'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const events = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { dataLayer: string[][] }).dataLayer
      .filter((row) => row[0] === 'event')
      .map((row) => row[1]),
  )
const raw = (page: Page) => page.evaluate(() => localStorage.getItem('wallgo.match'))
const stones = (page: Page) => page.getByRole('grid').locator('.stone')

test.beforeEach(async ({ page }) => {
  await spyEvents(page)
  await page.addInitScript(() => localStorage.setItem('wallgo.pauseDemo', 'true'))
  await page.goto('/')
})

test('a reload preserves a partial turn, its deadline, keyboard focus and undo/redo', async ({
  page,
}) => {
  await page.clock.install()
  await page.locator('.mode.pvp').click()
  for (const xy of ['0-0', '6-0', '6-6', '0-6'])
    await page
      .getByTestId('cell-' + xy)
      .locator('button')
      .click()
  await button(page, 'Red B6').click()
  await button(page, 'Move to C6').click()
  await page.clock.fastForward(70000)
  await page.reload()
  const resume = page.locator('.resume')
  await expect(resume).toContainText('Red to play')
  await page.clock.fastForward(120000)
  await resume.press('Enter')
  await expect(page.getByTestId('cell-2-1')).toBeFocused()
  await expect(button(page, 'Red C6')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('countdown')).toHaveText(/^0:(1\d|20)$/)
  await button(page, 'Undo').click()
  await expect(button(page, 'Red B6')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await resume.click()
  await button(page, 'Redo').click()
  await expect(button(page, 'Red C6')).toHaveAttribute('aria-pressed', 'true')
  await page.clock.fastForward(21000)
  await expect(page.locator('.timeout-note')).toContainText('C6')
  await expect(page.locator('h1')).toHaveText('Blue to play')
  await expect(page.locator('.match .wall')).toHaveCount(1)
  await button(page, 'Menu').click()
  await button(page, 'Discard game').click()
  await expect(page.locator('.modes')).toBeVisible()
  await expect(resume).toHaveCount(0)
  expect(await events(page)).toEqual(['game_resume', 'game_resume', 'game_abandon'])
  expect(await raw(page)).toBeNull()
})

test('save, tutorial, cancel overwrite, resume and replace do not double count the game', async ({
  page,
}) => {
  await page.locator('.mode.pvp').click()
  await page.getByTestId('cell-0-0').locator('button').click()
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await expect(page.locator('.resume')).toContainText('Blue to play')
  const before = await raw(page)
  await page.locator('.learn').click()
  await page.locator('.exit-lesson').click()
  await page.locator('.mode.pvp').click()
  await expect(page.getByRole('dialog')).toContainText('replace')
  await page.keyboard.press('Escape')
  expect(await raw(page)).toBe(before)
  await page.locator('.resume').click()
  await page.getByTestId('cell-6-0').locator('button').click()
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await page.locator('.mode.pvp').click()
  await button(page, 'Replace game').click()
  await expect(stones(page)).toHaveCount(4)
  await expect(button(page, 'Undo')).toBeDisabled()
  const log = await events(page)
  expect(log.filter((e) => e === 'first_human_action')).toHaveLength(1)
  expect(log.filter((e) => e === 'game_start')).toHaveLength(2)
  expect(log.filter((e) => e === 'game_abandon')).toHaveLength(1)
  expect(log.filter((e) => e === 'game_resume')).toHaveLength(1)
})

test('reload, replace from AI setup, save and return home with a single guard', async ({
  page,
}) => {
  await page.locator('.mode.pvp').click()
  await page.reload()
  await page.locator('.mode.ai').click()
  await page.locator('[data-seat=B] .ai-toggle').click()
  await page.getByRole('menuitemradio', { name: /Hard/ }).click()
  await button(page, 'Start game').click()
  await button(page, 'Replace game').click()
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await expect(page.locator('.resume')).toContainText('Hard')
  await page.locator('.resume').click()
  await page.goBack()
  await button(page, 'Discard game').click()
  await expect(page.locator('.modes')).toBeVisible()
  expect(await raw(page)).toBeNull()
})

test('reload during AI search resumes only the pending turn and keeps both replies', async ({
  page,
}) => {
  const pattern = '**/AIWorker-*.js'
  await page.route(pattern, (r) =>
    r.fulfill({ contentType: 'text/javascript', body: 'self.onmessage = () => {}' }),
  )
  await page.locator('.mode.ai').click()
  await page.locator('[data-seat=B] .ai-toggle').click()
  await page.getByRole('menuitemradio', { name: /Hard/ }).click()
  await button(page, 'Start game').click()
  await page.getByTestId('cell-0-0').locator('button').click()
  await expect(page.locator('.playfield')).toHaveAttribute('aria-busy', 'true')
  await page.reload()
  await page.unroute(pattern)
  await expect(page.locator('.resume')).toContainText('Hard')
  await page.locator('.resume').click()
  await expect(stones(page)).toHaveCount(7, { timeout: 10000 })
  await expect(page.getByTestId('replay')).toBeVisible()
  await page.reload()
  await page.locator('.resume').click()
  await expect(stones(page)).toHaveCount(7)
  await expect(page.getByTestId('replay')).toBeVisible()
  await button(page, 'Undo').click()
  await expect(stones(page)).toHaveCount(4)
  await button(page, 'Redo').click()
  await expect(stones(page)).toHaveCount(7)
  expect(await events(page)).toEqual(['game_resume'])
})

test('an unreadable save or blocked storage still allows play and a safe exit', async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem('wallgo.match', 'invalid'))
  await page.reload()
  await expect(page.locator('.resume')).toHaveCount(0)
  await page.evaluate(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    }),
  )
  await page.locator('.mode.pvp').click()
  await expect(page.getByText(/isn’t being saved/)).toBeVisible()
  await page.getByTestId('cell-0-0').locator('button').click()
  await expect(stones(page)).toHaveCount(5)
  await button(page, 'Menu').click()
  await expect(button(page, 'Save & exit')).toHaveCount(0)
  await button(page, 'Discard game').click()
  await expect(page.locator('.modes')).toBeVisible()
})

test('a failed overwrite keeps the previous save and reports no abandonment for it', async ({
  page,
}) => {
  await page.locator('.mode.pvp').click()
  await page.getByTestId('cell-0-0').locator('button').click()
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await expect(page.locator('.resume')).toBeVisible()
  const before = await raw(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'wallgo.match') throw new DOMException('Full', 'QuotaExceededError')
      original.call(this, key, value)
    }
  })
  await page.locator('.mode.pvp').click()
  await button(page, 'Replace game').click()
  await expect(page.getByText(/isn’t being saved/)).toBeVisible()
  expect(await raw(page)).toBe(before)
  expect(await events(page)).not.toContain('game_abandon')
  await button(page, 'Menu').click()
  await button(page, 'Discard game').click()
  await expect(page.locator('.resume')).toContainText('Blue to play')
  expect(await raw(page)).toBe(before)
})

test('a second tab takes over without stale writes or extra outcome events', async ({
  page,
  context,
}) => {
  await page.locator('.mode.pvp').click()
  await expect(stones(page)).toHaveCount(4)
  const second = await context.newPage()
  await second.goto('/')
  await second.locator('.resume').click()
  await second.getByTestId('cell-0-0').locator('button').click()
  const current = await raw(second)
  await expect(page.getByText(/isn’t being saved/)).toBeVisible()
  await page.getByTestId('cell-6-0').locator('button').click()
  await button(page, 'Menu').click()
  await button(page, 'Discard game').click()
  await expect(page.locator('.modes')).toBeVisible()
  expect(await raw(second)).toBe(current)
  expect(await events(page)).toEqual(['mode_select', 'game_start'])
  await second.close()
})

test('six localized continue buttons fit on small phones in either orientation', async ({
  page,
}) => {
  await page.locator('.mode.pvp').click()
  for (const lang of ['', 'es/', 'ja/', 'ko/', 'zh-Hans/', 'zh-Hant/']) {
    await page.goto('/' + lang)
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(page.locator('.resume')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('#multiplayer-note')).toBeInViewport({ ratio: 1 })
      await expect(
        page.locator('.learn'),
        `Tutorial on /${lang} at ${width}×${height}`,
      ).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
      await expect(page.locator('.resume')).not.toContainText('save.resume')
    }
  }
})
