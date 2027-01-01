import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

const players = process.argv[2] ?? '2'
const { budgets, samples } = JSON.parse(
  execFileSync('bun', [
    '--tsconfig-override',
    './tsconfig.app.json',
    'scripts/samples.ts',
    players,
  ]),
)
const file = readdirSync('dist/assets').find((name) => /^AIWorker-.*\.js$/.test(name))
assert(file, 'Build the site first')
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!process.env.CI && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const server = await preview({ preview: { host: '127.0.0.1', port: 4182 } })
try {
  const page = await browser.newPage()
  await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ body: '' }))
  await page.goto(server.resolvedUrls.local[0])
  for (const [level, budget] of Object.entries(budgets)) {
    const results = await page.evaluate(
      async ({ level, file, states }) => {
        const worker = new Worker('./assets/' + file, { type: 'module' })
        const times = []
        try {
          for (const [id, state] of states.entries()) {
            const reply = await new Promise((resolve, reject) => {
              const timer = setTimeout(() => reject(Error('No worker response')), 5000)
              worker.onerror = reject
              const start = performance.now()
              worker.onmessage = ({ data }) => {
                clearTimeout(timer)
                if (data.id !== id) reject(Error('Wrong response'))
                resolve({ ...data, ms: performance.now() - start })
              }
              worker.postMessage({ id, state: { ...state, legal: new Set() }, level })
            })
            times.push(reply)
          }
        } finally {
          worker.terminate()
        }
        return times
      },
      { level, file, states: samples.map((s) => s.state) },
    )
    const ms = results.map((r) => r.ms).sort((a, b) => a - b)
    const p = (q) => Number(ms[Math.ceil(ms.length * q) - 1].toFixed(1))
    const invalid = results.filter(
      (r, i) => !samples[i].legal.some((a) => isDeepStrictEqual(a, r.action)),
    ).length
    const timeouts = results.filter((r) => r.timedOut || r.ms >= budget).length
    console.log({
      players,
      level,
      samples: ms.length,
      p50: p(0.5),
      p95: p(0.95),
      max: p(1),
      invalid,
      timeouts,
    })
    if (invalid || timeouts || p(0.95) > budget) process.exitCode = 1
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
