import { expect, it } from 'vitest'
import { choose } from '@/ai/search'
import { makeInitialState } from '@/store/gameState'
import { nextFrame, showcase, type DemoFrame } from './showcase'

it('plays a legal exhibition through scoring and starts a fresh setup', () => {
  const before = structuredClone(showcase)
  let frame: DemoFrame = { position: showcase, turnId: 0 }
  const players = new Set()
  for (let i = 0; i < 84 && frame.position.phase !== 'finished'; i++) {
    const { position } = frame
    const { action } = choose(position, 'easy', () => 0)
    players.add(position.turn)
    frame = nextFrame(frame, action)
    expect(frame.last?.side).toBe(position.turn)
    expect(frame.last?.trail[0].wall).toBeDefined()
  }
  expect(players.size).toBe(2)
  expect(frame.position.result?.finished).toBe(true)
  const fresh = nextFrame(frame)
  expect(fresh.last).toBeUndefined()
  expect(fresh.position).toEqual(makeInitialState())
  expect(showcase).toEqual(before)
})

it('uses a legal fallback if a demo request fails', () => {
  const frame = nextFrame({ position: showcase, turnId: 0 })
  expect(frame.last?.side).toBe('R')
  expect(frame.position.turn).toBe('B')
  expect(frame.last?.trail[0].wall).toBeDefined()
})
