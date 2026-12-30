import { expect, it } from 'vitest'
import { checkGameEnd } from './game'
import { steps, lessonPositions } from './lesson'
import { getTerritoryMap } from './territory'
import { useGame } from '@/store'

it('plays through setup, the blue reply and a real one-point enclosure in isolation', () => {
  const before = useGame.getState()
  const frames = lessonPositions()
  expect(frames).toHaveLength(steps.length + 1)
  expect(frames[0].stonesPlaced).toEqual({ R: 3, B: 4 })
  expect(frames[1].phase).toBe('playing')
  expect(frames[2].legal.has('0,0')).toBe(true)
  expect(frames[3].stepsTaken).toBe(2)
  expect(frames[4].board[0][6].wallLeft).toBe('B')
  expect(frames[4].board[1][0].wallTop).toBe('R')
  expect(frames[5].board[0][1].wallLeft).toBeNull()
  expect(getTerritoryMap(frames[5].board)[0][0]).toBeNull()
  const end = frames[6]
  expect(getTerritoryMap(end.board)[0][0]).toBe('R')
  expect(checkGameEnd(end.board, end.players)).toMatchObject({
    finished: false,
    score: { R: 1, B: 0 },
  })
  expect(useGame.getState()).toBe(before)
})
