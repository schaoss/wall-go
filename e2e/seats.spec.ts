import { expect, test, type Page } from '@playwright/test'

const read = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('wallgo.match')!))
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const picker = (page: Page, side: string) => page.locator('[data-seat=' + side + '] .ai-toggle')
async function open(page: Page, count: number) {
  await page.addInitScript(() => localStorage.setItem('wallgo.pauseDemo', 'true'))
  await page.goto('/')
  await page.locator('.mode.ai').click()
  for (let i = 2; i < count; i++) await button(page, 'More players').click()
}

test('inline levels can be cancelled, changed and restored without shifting rows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page, 4)
  await expect(button(page, 'More players')).toBeDisabled()
  const start = button(page, 'Start game')
  const positions = () =>
    page
      .locator('.seat-row,.seat-start')
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().top + window.scrollY))
  const before = await positions()
  const red = picker(page, 'R')
  await red.click()
  await expect(page.locator('[data-level=middle]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(red).toBeFocused()
  await expect(red).toHaveAttribute('aria-pressed', 'false')
  await red.click()
  await page.goBack()
  await expect(red).toBeFocused()
  await expect(red).toHaveAttribute('aria-expanded', 'false')
  await red.press('ArrowDown')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(red).toContainText('Hard')
  await expect(start).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('one human')
  expect(await positions()).toEqual(before)
  await page.getByRole('button', { name: /1P Red.*Human/ }).click()
  await picker(page, 'Y').click()
  await page.locator('[data-level=beginner]').click()
  expect(await positions()).toEqual(before)
  await button(page, 'Fewer players').click()
  await button(page, 'Fewer players').click()
  await expect(page.locator('.seat-row')).toHaveCount(2)
  await button(page, 'More players').click()
  await button(page, 'More players').click()
  await expect(picker(page, 'Y')).toContainText('Beginner')
  await expect(start).toBeEnabled()
  expect(await read(page)).toBeNull()
})

test('three seats resume a pending AI between two humans and undo only the last decision', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, 3)
  await page.getByRole('button', { name: /3P Green.*Human/ }).click()
  await picker(page, 'B').click()
  await page.locator('[data-level=hard]').click()
  const pattern = '**/AIWorker-*.js'
  await page.route(pattern, (r) =>
    r.fulfill({ contentType: 'text/javascript', body: 'self.onmessage=()=>{}' }),
  )
  await button(page, 'Start game').click()
  await page.locator('.place-target').first().click()
  await expect(page.locator('.playfield')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('.place-target')).toHaveCount(0)
  await page.reload()
  await page.unroute(pattern)
  await expect(page.locator('.resume')).toContainText('Hard')
  await page.locator('.resume').click()
  await expect(page.locator('.match')).toHaveAttribute('data-turn', 'G')
  const previous = await read(page)
  expect(previous.cursor).toBe(2)
  expect(previous.plays[1].source).toBe('ai')
  await page.locator('.place-target').first().click()
  await expect(page.getByTestId('instruction')).toContainText('second stone')
  await button(page, 'Undo').click()
  expect((await read(page)).cursor).toBe(2)
  await button(page, 'Undo').click()
  expect((await read(page)).cursor).toBe(0)
  await button(page, 'Redo').click()
  expect((await read(page)).plays.slice(0, 2)).toEqual(previous.plays)
  await expect(page.locator('.match')).toHaveAttribute('data-turn', 'G')
})

test('four seats preserve six AI decisions, finish, review, rematch and reopen history', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, 4)
  for (const [side, level] of [
    ['B', 'hard'],
    ['G', 'beginner'],
  ]) {
    await picker(page, side).click()
    await page.locator('[data-level=' + level + ']').click()
  }
  await button(page, 'Start game').click()
  await page.locator('.place-target').first().click()
  const trail = page.getByTestId('ai-trace').locator(':scope > g')
  await expect(trail).toHaveCount(6)
  expect(
    await trail.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-player'))),
  ).toEqual(['B', 'G', 'Y', 'Y', 'G', 'B'])
  const before = await read(page)
  expect(before.version).toBe(3)
  expect(before.seats).toEqual([
    { side: 'R', controller: 'human' },
    { side: 'B', controller: 'ai', level: 'hard' },
    { side: 'G', controller: 'ai', level: 'beginner' },
    { side: 'Y', controller: 'ai', level: 'hard' },
  ])
  expect(before.progress).toMatchObject({ aiTurns: 6, humanTimeouts: 0 })
  await button(page, 'Undo').click()
  await expect(page.locator('.board-grid .stone')).toHaveCount(0)
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await expect(page.locator('.resume')).toContainText('Beginner')
  await page.reload()
  await page.locator('.resume').click()
  await button(page, 'Redo').click()
  await expect(trail).toHaveCount(6)
  expect((await read(page)).plays).toEqual(before.plays)
  await page.locator('.place-target').first().click()
  await expect(page.getByTestId('instruction')).toContainText('Select one')
  await page.evaluate(async () => {
    while (!document.querySelector('[data-testid=result]')) {
      const stone = document.querySelector<HTMLButtonElement>('.board-grid .stone:enabled')
      if (stone) {
        stone.click()
        await Promise.resolve()
        const action =
          document.querySelector<HTMLButtonElement>('[data-direction]') ??
          document.querySelector<HTMLButtonElement>('[data-break]')
        if (!action) throw Error('Missing legal wall or break')
        action.click()
        await Promise.resolve()
        if (action.hasAttribute('data-break'))
          document.querySelector<HTMLButtonElement>('[data-direction]')!.click()
      }
      await new Promise(requestAnimationFrame)
    }
  })
  await expect(page.getByTestId('ai-trace')).toHaveCount(0)
  await expect(page.getByTestId('replay')).toHaveCount(0)
  const final = await page.locator('.playfield .board-art').innerHTML()
  const scores = await page.locator('.player-score b').allTextContents()
  await page.getByTestId('review-game').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.review-scores b')).toHaveText(scores)
  expect(await dialog.getByRole('img').innerHTML()).toEqual(final)
  const slider = dialog.getByRole('slider')
  await slider.press('Home')
  await slider.press('ArrowRight')
  await slider.press('ArrowRight')
  await expect(dialog.locator('.review-move')).toContainText(/Blue.*Hard/)
  await slider.press('ArrowRight')
  await expect(dialog.locator('.review-move')).toContainText(/Green.*Beginner/)
  await page.keyboard.press('Escape')
  await page.locator('.end-actions [data-variant=success]').click()
  expect((await read(page)).seats).toEqual(before.seats)
  await button(page, 'Menu').click()
  await button(page, 'Save & exit').click()
  await page.getByTestId('history').click()
  await expect(dialog.getByRole('table')).toHaveCount(0)
  await expect(dialog.locator('.review-row').first()).toContainText('Hard')
  await dialog.locator('button.review-row').first().click()
  expect(await dialog.getByRole('img').innerHTML()).toEqual(final)
  expect((await read(page)).cursor).toBe(0)
})

test('all six languages fit four seat controls and the longest level on small screens', async ({
  page,
}) => {
  for (const lang of ['', 'zh-Hant/', 'zh-Hans/', 'ja/', 'ko/', 'es/']) {
    await page.goto('/' + lang)
    await page.locator('.mode.ai').click()
    const more = page.locator('.seat-count button').last()
    await more.click()
    await more.click()
    await picker(page, 'Y').click()
    await page.locator('[data-level=beginner]').click()
    for (const [width, height] of [
      [320, 568],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect(page.locator('[data-seat=Y] .ai-toggle')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.seat-start')).toBeInViewport({ ratio: 1 })
      expect(
        await page.evaluate(
          () =>
            [
              ...document.querySelectorAll(
                '.seat-switch button, .seat-count, .seat-row, .seat-order',
              ),
            ].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
        ),
      ).toBe(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
    }
  }
})
