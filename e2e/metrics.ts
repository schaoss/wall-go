import type { Page } from '@playwright/test'

// Local builds never create the Google tag. Inject an in-memory spy only in
// cases that assert event contents, without loading a third-party script.
export async function spyEvents(page: Page) {
  await page.addInitScript(() => {
    const dataLayer: unknown[][] = []
    Object.assign(window, { dataLayer, gtag: (...args: unknown[]) => dataLayer.push(args) })
  })
}
