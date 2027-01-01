import { expect, test } from '@playwright/test'

for (const count of [3, 4]) {
  test(`${count} local players can resume a wall break, undo, finish, review and play again`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.getByRole('button', { name: /New game/ }).click()
    const start = page.locator('.seat-start')
    await expect(start).toHaveAccessibleDescription(/4 stones/)
    await page.getByRole('button', { name: /2P Blue.*Human/ }).click()
    for (let i = 2; i < count; i++) await page.getByRole('button', { name: 'More players' }).click()
    await expect(start).toHaveAccessibleDescription(/2 stones and 1 wall break each/)
    await expect(page.locator('.seat-summary')).toHaveText(count + ' human players')
    await start.click()
    const match = page.locator('.multiplayer')
    await expect(page.getByRole('grid')).toHaveAccessibleName(/Tab to build or break a wall/)
    await page.locator('.controls .action-link').click()
    const rules = page.getByRole('dialog')
    const colors = ['Red', 'Blue', 'Green', 'Yellow'].slice(0, count)
    await expect(rules.locator('.setup-order li')).toHaveText(colors)
    await expect(rules.locator('.house-note')).toHaveCount(0)
    await expect(rules.locator('.rule-sections section')).toHaveCount(4)
    await expect(rules).not.toContainText('Walls are permanent')
    await expect(rules.locator('.break-legend')).toContainText('one step')
    const sides = 'RBGY'.slice(0, count).split('')
    const order = [...sides, ...[...sides].reverse()]
    await expect(rules.locator('.placement')).toHaveAttribute('data-players', String(count))
    expect(
      await rules.locator('.sequence i').evaluateAll((icons) => icons.map((i) => i.dataset.player)),
    ).toEqual(order)
    expect(await rules.locator('.placement').ariaSnapshot()).toContain(
      [...colors, ...[...colors].reverse()].join(', '),
    )
    await page.keyboard.press('Escape')
    const cell = (xy: string) => page.getByTestId('cell-' + xy)
    const stones = match.locator('.stone')
    await expect(stones).toHaveCount(0)
    const first = ['0-0', '6-0', '6-6', '0-6'].slice(0, count)
    const positions = first.concat(['1-5', '5-5', '5-1', '0-5'].slice(-count))
    for (const [i, pos] of positions.entries()) {
      await expect(match).toHaveAttribute('data-turn', order[i])
      if (i === count) {
        await expect(page.getByTestId('instruction')).toHaveText(
          (count === 3 ? 'Green' : 'Yellow') + ' places a second stone',
        )
      }
      await cell(pos).locator('.place-target').click()
      await expect(cell(pos).locator('.stone')).toHaveAttribute('data-player', order[i])
    }
    await expect(match.locator('.player-score')).toHaveCount(count)
    for (const [i, pos] of first.entries()) {
      await cell(pos).locator('.stone').click()
      await page.locator('[data-direction=' + ['right', 'left', 'top', 'right'][i] + ']').click()
    }
    await cell('0-0').locator('.stone').click()
    await expect(page.getByTestId('instruction')).toContainText('once per game')
    const cross = page.locator('[data-break=right]')
    await expect(cross).toHaveAccessibleName(/Break wall.*right.*B7.*one step/)
    await cell('0-0').focus()
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-direction=bottom]')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(cross).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(cell('1-0')).toBeFocused()
    await expect(cell('1-0').locator('.stone')).toHaveAttribute('aria-pressed', 'true')
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('wallgo.match')!))
    expect(stored.version).toBe(2)
    expect(stored.seats.map((s: { side: string }) => s.side)).toEqual(sides)
    expect(stored.plays.at(-1).action.breakWall).toBe(true)
    await page.reload()
    await expect(page.locator('.resume')).toContainText(count + ' Players')
    await page.locator('.resume').click()
    await expect(cell('1-0').locator('.stone')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.scores svg')).toHaveCount(count - 1)
    await expect(page.locator('.scores [data-player=R]')).toContainText('Wall break used')
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await expect(page.locator('[data-break=right]')).toBeVisible()
    await expect(page.locator('.scores [data-player=R] [role=img]')).toHaveAccessibleName(
      'One wall break left',
    )
    await page.getByRole('button', { name: 'Redo', exact: true }).click()
    await page.locator('[data-direction=bottom]').click()
    await page.evaluate(async () => {
      for (let i = 0; i < 96 && !document.querySelector('[data-testid=result]'); i++) {
        const stone = document.querySelector<HTMLButtonElement>('.board-grid .stone:enabled')
        if (!stone) throw new Error('No active stone')
        stone.click()
        await Promise.resolve()
        const action =
          document.querySelector<HTMLButtonElement>('[data-direction]') ??
          document.querySelector<HTMLButtonElement>('[data-break]')
        if (!action) throw new Error('No action')
        action.click()
        await Promise.resolve()
        if (action.hasAttribute('data-break')) {
          document.querySelector<HTMLButtonElement>('[data-direction]')!.click()
          await Promise.resolve()
        }
      }
    })
    await expect(page.getByTestId('result')).toBeVisible()
    const final = await match.locator('.board-art').innerHTML()
    const scores = await match.locator('.player-score b').allTextContents()
    await page.getByTestId('review-game').click()
    const review = page.getByRole('dialog')
    await expect(review.locator('.review-scores b')).toHaveText(scores)
    expect(await review.getByRole('img').innerHTML()).toEqual(final)
    const slider = review.getByRole('slider')
    await slider.press('Home')
    for (let i = 0; i < count * 3 + 1; i++) await slider.press('ArrowRight')
    await expect(review.locator('.review-move')).toContainText(/broke|break/i)
    await page.keyboard.press('Escape')
    await page.locator('.end-actions [data-variant=success]').click()
    await expect(match.locator('.player-score')).toHaveCount(count)
    await expect(stones).toHaveCount(0)
    await expect(match).toHaveAttribute('data-turn', 'R')
  })
}
