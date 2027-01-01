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
  const events = new GameEvents({ mode: 'ai', level: 'middle', side: 'B' })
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
    has_human_action: 0,
    ai_turns: 0,
    ai_timeouts: 1,
    human_timeouts: 0,
    fallback_count: 0,
    ui_language: document.documentElement.lang,
    funnel_version: 2,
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
  expect(spy.mock.calls[5][2]).toMatchObject({ has_human_action: 0 })
})
it('supports disabled and blocked analytics', () => {
  openRules()
  window.gtag = () => {
    throw Error('blocked')
  }
  const events = new GameEvents({ mode: 'pvp', level: 'middle', side: 'B' })
  events.start()
  events.end(playing())
})

it('distinguishes the first accepted human action from automatic plays in each game', () => {
  const spy = vi.fn()
  window.gtag = spy
  const events = new GameEvents({ mode: 'ai', level: 'easy', side: 'R' })
  events.start()
  events.played('R', true)
  events.played('B', true)
  events.fallback()
  expect(spy).toHaveBeenCalledTimes(1)
  events.played('B', false)
  events.played('B', false)
  events.restart(playing())
  events.played('B', false)
  events.end(playing())
  expect(spy.mock.calls.map((call) => call[1])).toEqual([
    'game_start',
    'first_human_action',
    'game_abandon',
    'game_restart',
    'game_start',
    'first_human_action',
    'game_abandon',
  ])
  expect(spy.mock.calls[2][2]).toMatchObject({
    ai_turns: 1,
    human_timeouts: 1,
    has_human_action: 1,
    fallback_count: 1,
  })
  expect(spy.mock.calls[3][2]).toMatchObject({ has_human_action: 1 })
  expect(spy.mock.calls[6][2]).toMatchObject({
    ai_turns: 0,
    human_timeouts: 0,
    has_human_action: 1,
    fallback_count: 0,
  })
})
