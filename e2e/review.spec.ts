import { startLocal } from './start'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wallgo.pauseDemo', 'true'))
  await page.goto('/')
})

async function finish(page: Page, move = false) {
  await startLocal(page)
  for (const xy of ['0-0', '6-0', '6-6', '0-6']) {
    await page
      .getByTestId('cell-' + xy)
      .locator('.place-target')
      .click()
  }
  if (move) {
    await page.getByRole('button', { name: 'Red A7' }).click()
    await page.getByRole('button', { name: 'Move to B7' }).click()
    await page.getByRole('button', { name: 'Move to C7' }).click()
    await page.getByRole('button', { name: 'Build bottom wall at C7' }).click()
  }
  await page.evaluate(async () => {
    for (let i = 0; i < 84; i++) {
      const stone = document.querySelector<HTMLButtonElement>('.board-grid .stone:enabled')
      if (!stone) return
      stone.click()
      await Promise.resolve()
      document.querySelector<HTMLButtonElement>('.directions button')?.click()
      await Promise.resolve()
    }
  })
  await expect(page.getByTestId('result')).toBeVisible()
}

test('review a finished game, step whole turns and export the final board from an earlier turn', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await finish(page, true)
  const live = await page.getByTestId('board-container').locator('.board-art').innerHTML()
  const history = await page.evaluate(() => localStorage.getItem('wallgo.history'))
  const open = page.getByTestId('review-game')
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Review game' })
  const slider = dialog.getByRole('slider')
  const board = dialog.getByRole('img')
  await expect(slider).toBeFocused()
  expect(await board.innerHTML()).toBe(live)
  const last = Number(await slider.getAttribute('max'))
  await expect(slider).toHaveValue(String(last))
  await dialog.getByRole('button', { name: 'Previous turn' }).click()
  await expect(slider).toHaveValue(String(last - 1))
  await slider.press('Home')
  await expect(slider).toHaveValue('0')
  await expect(board).toHaveAccessibleName(/Starting position/)
  await slider.press('ArrowRight')
  await expect(board).toHaveAccessibleName(/Red · Placed at A7/)
  for (let i = 1; i < 5; i++) await dialog.getByRole('button', { name: 'Next turn' }).click()
  await expect(board).toHaveAccessibleName(/A7 → B7 → C7.*Wall \(bottom\)/)
  const exported = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download final board/ }).click()
  const file = await exported
  expect(file.suggestedFilename()).toBe('wall-go.svg')
  const svg = await readFile(await file.path(), 'utf8')
  expect(svg).toContain('Wall Go')
  const downloaded = await page.evaluate((image) => {
    const parser = new DOMParser()
    const root = parser.parseFromString(image, 'image/svg+xml').documentElement
    if (root.localName !== 'svg' || root.querySelector('parsererror')) return null
    const doc = parser.parseFromString(image, 'text/html')
    return doc.querySelector('.board-art')?.innerHTML
  }, svg)
  expect(downloaded).toBe(live)
  expect(svg).not.toMatch(/<script|href=|wallgo\.history/)
  await slider.press('End')
  await dialog.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(slider).toHaveValue('1')
  await dialog.getByRole('button', { name: 'Pause' }).click()
  await page.setViewportSize({ width: 568, height: 320 })
  await expect(board).toBeInViewport({ ratio: 1 })
  await expect(dialog.getByRole('button', { name: 'Final position' })).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('wallgo.history'))).toBe(history)
  expect(await page.evaluate(() => localStorage.getItem('wallgo.match'))).toBeNull()
})

test('Back dismisses history without losing the unfinished match', async ({ page }) => {
  await startLocal(page)
  await page.reload()
  await expect(page.locator('.resume')).toBeVisible()
  const save = await page.evaluate(() => localStorage.getItem('wallgo.match'))
  await page.getByTestId('history').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.resume')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('wallgo.match'))).toBe(save)
})

test('history survives reload, counts human wins by level and confirms destructive changes', async ({
  page,
}) => {
  await finish(page)
  // Replay the same legal in-place walls with alternate AI seats, newest game first.
  await page.evaluate(() => {
    const [local] = JSON.parse(localStorage.getItem('wallgo.history')!)
    const ai = (side: string, id: string, level = 'easy') => ({
      ...local,
      id,
      config: { mode: 'ai', side, level },
      plays: local.plays.map((p: { side: string }) => ({ ...p, automatic: p.side === side })),
    })
    localStorage.setItem(
      'wallgo.history',
      JSON.stringify([
        ai('R', 'win'),
        ai('B', 'hard', 'hard'),
        ai('B', 'loss'),
        ai('R', 'older'),
        local,
      ]),
    )
  })
  await page.reload()
  await page.getByTestId('history').click()
  const history = page.getByRole('dialog', { name: 'Game history' })
  const easy = history.getByRole('row', { name: /Easy/ })
  await expect(easy.getByRole('cell')).toHaveText(['67%', '2 · 0 · 1', '1'])
  await expect(history.getByRole('row', { name: /Hard/ }).getByRole('cell')).toHaveText([
    '0%',
    '0 · 0 · 1',
    '0',
  ])
  const row = history.locator('.review-row').first()
  await row.click()
  const replay = page.getByRole('dialog', { name: 'Review game' })
  await expect(replay).toContainText('Blue wins')
  await replay.getByRole('button', { name: 'Game history' }).click()
  await expect(row).toBeFocused()
  const remove = history.getByRole('button', { name: /Delete game/ }).first()
  await remove.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(history.getByRole('listitem')).toHaveCount(5)
  await remove.click()
  await page
    .getByRole('dialog', { name: 'Delete game' })
    .getByRole('button', { name: 'Delete game' })
    .click()
  await expect(easy.getByRole('cell')).toHaveText(['50%', '1 · 0 · 1', '0'])
  await history.getByRole('button', { name: 'Clear history' }).click()
  await page
    .getByRole('dialog', { name: 'Clear history' })
    .getByRole('button', { name: 'Clear history' })
    .click()
  await expect(history.getByRole('status')).toContainText('Finish a game')
  expect(await page.evaluate(() => localStorage.getItem('wallgo.history'))).toBeNull()
})
