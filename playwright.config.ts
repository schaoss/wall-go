import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const baseURL = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  use: {
    baseURL,
    locale: 'en-US',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath:
        !process.env.CI && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
    },
  },
  webServer: {
    command: 'bun run preview --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
