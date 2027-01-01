import { spyEvents } from './metrics'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await spyEvents(page)
  // Count only match workers here. The self-play worker is covered in demo.spec.ts.
  await page.addInitScript(() => localStorage.setItem('wallgo.pauseDemo', 'true'))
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

test('all four Spanish wall choices fit on a small phone in both orientations', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await start(page)
  await page.getByRole('button', { name: 'Change language' }).click()
  await page.getByRole('link', { name: 'Español' }).click()
  await page.getByRole('button', { name: 'Rojo B6' }).click()
  const choices = page.locator('.directions')
  await expect(choices.getByRole('button')).toHaveCount(4)
  await expect(choices).toBeInViewport({ ratio: 1 })
  await page.setViewportSize({ width: 568, height: 320 })
  await expect(choices).toBeInViewport({ ratio: 1 })
  await choices.getByRole('button', { name: 'izquierda' }).click()
  await expect(page.getByRole('heading')).toHaveText('Turno de Azul')
})

test('AI plays first on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: /vs AI/ }).click()
  const levels = page.locator('[data-seat=B] .ai-toggle')
  await expect(levels).toContainText('🐵 Medium')
  await levels.click()
  await expect(page.getByRole('menuitemradio')).toHaveText([
    '🌱 Beginner',
    '🌿 Easy',
    '🐵 Medium✓',
    '👾 Hard',
  ])
  await expect(page.locator('[data-level=middle]')).toHaveAttribute('aria-checked', 'true')
  await page.locator('[data-level=beginner]').click()
  await expect(levels).toContainText('Beginner')
  await page.getByRole('button', { name: 'Swap seats' }).click()
  await expect(page.locator('[data-seat=R] .ai-toggle')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.locator('.status')).toContainText('Beginner')
  await expect(page.locator('[data-cell-x] button.rounded-full')).toHaveCount(5)
})

test('one deadline covers both steps, then a legal wall ends the turn', async ({ page }) => {
  await page.clock.install()
  await start(page)
  await page.clock.fastForward(35000)
  await page.getByTestId('cell-0-0').locator('button').click()
  await page.getByTestId('cell-1-0').locator('button').click()
  await expect(page.getByTestId('instruction')).toContainText('1')
  await page.clock.fastForward(47000)
  await expect(page.getByTestId('countdown')).toHaveText(/^0:0[0-9]$/)
  await page.getByTestId('cell-2-0').locator('button').click()
  await expect(page.getByTestId('instruction')).toContainText('Build a wall')
  await page.clock.fastForward(9000)
  await expect(page.getByRole('heading')).toHaveText('Blue to play')
  await expect(page.getByTestId('cell-2-0').locator('button.rounded-full')).toHaveCount(1)
})

for (const [width, height] of [
  [390, 844],
  [844, 390],
  [768, 1024],
  [1280, 800],
]) {
  test('finish and restart a local game at ' + width + 'x' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    let workers = 0
    page.on('worker', () => workers++)
    await start(page)
    const board = await page.getByTestId('board-container').boundingBox()
    expect(board!.y + board!.height).toBeLessThanOrEqual(height)
    expect(board!.x + board!.width).toBeLessThanOrEqual(width)
    // Repeatedly build a wall in place until the territories separate.
    await page.evaluate(async () => {
      for (let i = 0; i < 84 && !document.querySelector('[data-testid=result]'); i++) {
        for (const stone of Array.from(
          document.querySelectorAll<HTMLButtonElement>('[data-cell-x] button.rounded-full:enabled'),
        )) {
          stone.click()
          await Promise.resolve()
          const wall = document.querySelector<HTMLButtonElement>(
            '.controls button:not(.bg-transparent)',
          )
          if (!wall) continue
          wall.click()
          await Promise.resolve()
          break
        }
      }
    })
    await expect(page.getByTestId('result')).toContainText('Largest territory')
    expect(await page.evaluate(() => localStorage.getItem('wallgo.match'))).toBeNull()
    await page.getByRole('button', { name: 'Play Again' }).click()
    await expect(page.getByTestId('instruction')).toContainText('Place a stone')
    expect(
      await page.evaluate(() => JSON.parse(localStorage.getItem('wallgo.match')!).plays),
    ).toEqual([])
    await expect(page.getByTestId('cell-0-0')).toBeFocused()
    await expect(page.getByRole('grid').locator('[tabindex="0"]')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(workers).toBe(0)
    const events = await page.evaluate(() =>
      (window as unknown as { dataLayer: Array<[string, string]> }).dataLayer
        .filter((row) => row[0] === 'event')
        .map((row) => row[1]),
    )
    expect(events).toEqual([
      'mode_select',
      'game_start',
      'first_human_action',
      'game_complete',
      'game_restart',
      'game_start',
    ])
  })
}

test('a real worker plays a full turn, survives undo/redo and releases the board on exit', async ({
  page,
}) => {
  const workers: string[] = []
  page.on('worker', (worker) => workers.push(worker.url()))
  await page.getByRole('button', { name: /vs AI/ }).click()
  await page.locator('[data-seat=B] .ai-toggle').click()
  await page.getByRole('menuitemradio', { name: /Hard/ }).click()
  await page.getByRole('button', { name: 'Swap seats' }).click()
  await expect(page.locator('[data-seat=R] .ai-toggle')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Start game' }).click()
  for (let i = 0; i < 2; i++)
    await page
      .getByRole('button', { name: /Place a stone/ })
      .first()
      .click()
  await expect(page.getByTestId('instruction')).toHaveText(/Select one/, { timeout: 12000 })
  await expect(page.getByRole('heading')).toHaveText('Blue to play')
  expect(workers).toHaveLength(1)
  const grid = page.getByTestId('board-grid')
  const trace = page.getByTestId('ai-trace')
  await expect(trace.locator('.trace-wall')).toHaveCount(1)
  const after = await grid.innerHTML()
  const stone = grid.locator('.stone:enabled').first()
  await stone.click()
  await expect(page.getByTestId('replay')).toHaveCount(0)
  await stone.click()
  await expect(page.getByTestId('replay')).toBeVisible()
  await page.getByTestId('replay').click()
  expect(await grid.innerHTML()).toBe(after)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(trace).toHaveCount(0)
  await expect(grid.locator('button.rounded-full')).toHaveCount(6)
  await page.getByRole('button', { name: 'Redo' }).click()
  expect(await grid.innerHTML()).toBe(after)
  await page.getByRole('button', { name: 'Game Rules' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Discard game' }).click()
  await page.getByRole('button', { name: /2 Players/ }).click()
  await expect(grid.locator('button.rounded-full')).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
  expect(workers).toHaveLength(1)
})

test('rules show the live clock and closing dialogs restores keyboard focus', async ({ page }) => {
  await page.clock.install()
  await start(page)
  await page.getByRole('button', { name: 'Red A7' }).click()
  await expect(page.getByRole('button', { name: 'Build right wall at A7' })).toBeVisible()
  await expect(page.getByTestId('instruction')).toContainText('A7')
  const rules = page.getByRole('button', { name: 'Game Rules' })
  await rules.click()
  const dialog = page.getByRole('dialog', { name: 'Game Rules' })
  await expect(dialog.getByRole('timer')).toContainText('Red to play')
  await page.clock.fastForward(92000)
  await expect(dialog.getByRole('timer')).toContainText('Blue to play')
  await page.keyboard.press('Escape')
  await expect(rules).toBeFocused()
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.click()
  await expect(page.getByRole('dialog', { name: 'Home' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(menu).toBeFocused()
})

test('keyboard explores all cells from a single stop and announces both sides of a wall', async ({
  page,
}) => {
  await page.locator('.mode.pvp').press('Enter')
  const grid = page.getByRole('grid')
  await expect(grid.getByRole('gridcell')).toHaveCount(49)
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  await expect(page.getByTestId('cell-0-0')).toBeFocused()
  const press = async (...keys: string[]) => {
    for (const key of keys) await page.keyboard.press(key)
  }
  await press('Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter')
  await press('ArrowLeft', 'ArrowLeft', 'ArrowDown', 'Enter')
  await expect(page.locator('.directions')).toBeVisible()
  await press('Escape')
  await expect(page.locator('.directions')).toHaveCount(0)
  await press('Enter', 'ArrowRight', 'Enter', 'Tab')
  await expect(page.locator('.directions button').first()).toBeFocused()
  await page.locator('[data-direction=bottom]').press('Enter')
  const square = page.getByTestId('cell-2-1')
  await expect(square).toBeFocused()
  await expect(square).toHaveAccessibleName(/C6.*Walls bottom Red/)
  await expect(page.getByTestId('cell-2-2')).toHaveAccessibleName(/C5.*Walls top Red/)
  await expect(page.locator('.arena .sr-only')).toContainText('Last play · Red · C6 · Walls bottom')
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  await press('Tab')
  await expect(page.getByRole('button', { name: 'Game Rules' })).toBeFocused()
})

test('timeout, undo and redo leave the first-human event untouched', async ({ page }) => {
  await page.clock.install()
  await page.locator('.mode.pvp').click()
  await page.clock.fastForward(91000)
  await page.getByRole('button', { name: 'Undo' }).click()
  await page.getByRole('button', { name: 'Redo' }).click()
  const names = () =>
    page.evaluate(() => (window as unknown as { dataLayer: string[][] }).dataLayer.map((e) => e[1]))
  expect(await names()).toEqual(['mode_select', 'game_start'])
  await page.locator('.place-target').first().click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await page.getByRole('button', { name: 'Redo' }).click()
  expect(await names()).toEqual(['mode_select', 'game_start', 'first_human_action'])
})
