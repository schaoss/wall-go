import { spyEvents } from './metrics'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await spyEvents(page)
  await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ body: '' }))
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function pick(page: Page, name: string) {
  await button(page, 'Board style').click()
  await button(page, name).click()
}

test('a visible demo plays both sides, pauses, releases its worker and never enters match history', async ({
  page,
}) => {
  await page.goto('/')
  const demo = page.locator('.demo-position')
  await expect(demo.locator('.wall')).toHaveCount(10)
  await expect(demo.locator('.wall')).toHaveCount(12, { timeout: 16000 })
  expect(page.workers()).toHaveLength(1)
  await button(page, 'Pause AI demo').click()
  await expect.poll(() => page.workers().length).toBe(0)
  const ply = await demo.getAttribute('data-ply')
  await pick(page, 'Ink on Paper')
  await expect(demo.locator('.board-art')).toHaveAttribute('data-board-style', 'ink')
  await page.clock.install()
  await page.clock.fastForward(12000)
  await expect(demo).toHaveAttribute('data-ply', ply!)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://wallgo.garyc.fyi/share.png',
  )
  await page.reload()
  await expect(button(page, 'Play AI demo')).toBeVisible()
  await expect(demo.locator('.board-art')).toHaveAttribute('data-board-style', 'ink')
  await button(page, 'Play AI demo').click()
  await expect(demo.locator('.wall')).toHaveCount(11, { timeout: 12000 })
  await page.getByRole('button', { name: /2 Players/ }).click()
  await expect.poll(() => page.workers().length).toBe(0)
  await expect(page.locator('.board-frame .wall')).toHaveCount(0)
  await expect(page.locator('.board-frame .stone')).toHaveCount(4)
  await expect(button(page, 'Undo')).toBeDisabled()
  const starts = await page.evaluate(() =>
    (window as unknown as { dataLayer: string[][] }).dataLayer
      .filter((row) => row[0] === 'event')
      .map((row) => row[1]),
  )
  expect(starts).toEqual(['mode_select', 'game_start'])
})

test('style changes keep a partial turn, deadline, undo and independent interface theme', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(button(page, 'Play AI demo')).toBeVisible()
  await page.clock.install()
  await page.getByRole('button', { name: /2 Players/ }).click()
  for (const xy of ['0-0', '6-0', '6-6', '0-6', '0-0', '1-0'])
    await page
      .getByTestId('cell-' + xy)
      .locator('button')
      .first()
      .click()
  await button(page, 'Board style').click()
  const dialog = page.getByRole('dialog')
  await page.clock.fastForward(32000)
  await expect(dialog.getByRole('timer')).toContainText(/0:5\d/)
  await button(page, 'The Chamber').click()
  await expect(button(page, 'Board style')).toBeFocused()
  await page.setViewportSize({ width: 568, height: 320 })
  await button(page, 'Toggle theme').click()
  for (const [key, name] of [
    ['ink', 'Ink on Paper'],
    ['night', 'Night Play'],
    ['classic', 'Classic'],
  ]) {
    await button(page, 'Board style').click()
    await expect(button(page, name)).toBeInViewport({ ratio: 1 })
    await button(page, name).click()
    await expect(page.getByTestId('board-container')).toHaveAttribute('data-board-style', key)
    await expect(button(page, 'Red B7')).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(page.getByTestId('countdown')).toHaveText(/0:5\d/)
  await button(page, 'Undo').click()
  await expect(button(page, 'Red A7')).toBeVisible()
  await button(page, 'Redo').click()
  await button(page, 'Build bottom wall at B7').click()
  await expect(page.getByRole('heading')).toHaveText('Blue to play')
})

test('tutorial supports all styles and Escape dismisses only the picker with storage blocked', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    }),
  )
  await page.goto('/')
  await expect(page.locator('.demo-position .board-art')).toHaveAttribute(
    'data-board-style',
    'classic',
  )
  await button(page, 'Guided tutorial').click()
  await page.keyboard.press('Enter')
  await button(page, 'Board style').click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('heading')).toHaveText('Choose your stone')
  await pick(page, 'Night Play')
  await button(page, 'Red D6').click()
  await pick(page, 'Ink on Paper')
  await button(page, 'Move to C7').click()
  await pick(page, 'The Chamber')
  await button(page, 'Build left wall at C7').click()
  await pick(page, 'Classic')
  await button(page, 'Red C7').click()
  await expect(button(page, 'Move to C6')).toBeVisible()
  await expect(page.getByTestId('board-container')).toHaveAttribute('data-board-style', 'classic')
})
