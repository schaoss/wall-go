import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ body: '' }))
  await page.goto('/?utm_source=check#play')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://wallgo.garyc.fyi/',
  )
})

async function start(page: Page) {
  await page.getByRole('button', { name: /2 Players/ }).click()
  await expect(page.getByTestId('board-grid').locator('[data-cell-x]')).toHaveCount(49)
  for (const xy of ['0-0', '6-0', '6-6', '0-6']) {
    const cell = page.getByTestId('cell-' + xy)
    await cell.locator('button').click()
    await expect(cell.locator('button.rounded-full')).toHaveCount(1)
  }
}

test('place, move twice, build a wall and undo/redo', async ({ page }) => {
  await start(page)
  for (const x of [0, 1, 2])
    await page
      .getByTestId('cell-' + x + '-0')
      .locator('button')
      .click()
  const wall = page.getByRole('button', { name: /Build bottom wall/ })
  await wall.click()
  await expect(wall).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(wall).toBeVisible()
  await page.getByRole('button', { name: 'Redo' }).click()
  await expect(wall).toHaveCount(0)
})

test('AI plays first on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: /vs AI/ }).click()
  await page.getByRole('button', { name: /Second/ }).click()
  await expect(page.locator('[data-cell-x] button.rounded-full')).toHaveCount(5)
})
