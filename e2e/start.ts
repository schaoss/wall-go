import type { Page } from '@playwright/test'

export async function startLocal(page: Page, input: 'click' | 'tap' | 'keyboard' = 'click') {
  for (const selector of ['.mode.new-game', '[data-seat=B] .seat-switch > button', '.seat-start']) {
    const button = page.locator(selector)
    if (input === 'keyboard') await button.press('Enter')
    else await button[input]()
  }
}
