import { expect, it, vi, afterEach } from 'vitest'
import { GameEvents, openRules } from './analytics'
import { playing, endgame } from '@/test/fixtures'
import { applyAction } from '@/utils/rules'

afterEach(() => {
  delete window.gtag
})
it('counts starts and outcomes once, with a separate start per rematch', () => {
  const spy = vi.fn()
  window.gtag = spy
  const events = new GameEvents('ai', 'middle', 'B')
  const final = applyAction(endgame(), { type: 'wall', pos: { x: 3, y: 0 }, dir: 'right' })!
  openRules()
  events.start()
  events.start()
  events.rules(playing())
  events.timeout(playing())
  events.end(final)
  events.end(final)
  events.restart(final)
  events.end(playing())
  events.end(playing())
  expect(spy.mock.calls.map((c) => c[1])).toEqual([
    'rules_open',
    'game_start',
    'rules_open',
    'ai_timeout',
    'game_complete',
    'game_restart',
    'game_start',
    'game_abandon',
  ])
  expect(spy.mock.calls[4][2]).toEqual({
    mode: 'ai',
    ai_side: 'B',
    ai_level: 'middle',
    phase: 'finished',
    winner: 'R',
    decided_by: 'total',
    red_score: 28,
    blue_score: 21,
    duration_sec: expect.any(Number),
  })
  expect(JSON.stringify(spy.mock.calls)).not.toMatch(/board|stone|\bpos\b|user_id|session_id/)
})
it('supports disabled and blocked analytics', () => {
  openRules()
  window.gtag = () => {
    throw Error('blocked')
  }
  const events = new GameEvents('pvp', 'middle', 'B')
  events.start()
  events.end(playing())
})
