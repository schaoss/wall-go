import { expect, it } from 'vitest'
import { checkGameEnd } from './game'
import { lessonFrames } from './lesson'
import { getTerritoryMap } from './territory'
import { useGame } from '@/store'
import { languages } from '@/site'

const frames = lessonFrames()
function frame(name: string) {
  return frames.find((f) => f.name === name)!
}

it('starts with the last placement and plays only legal red actions between blue replies', () => {
  const before = useGame.getState()
  const game = lessonFrames()
  expect(game[0].position.stonesPlaced).toEqual({ R: 3, B: 4 })
  for (const { position, step } of game) {
    if (!('pos' in step)) continue
    expect(position.turn).toBe('R')
    if (step.type === 'wall') expect(position.selected).toEqual(step.pos)
  }
  expect(frame('build').position.stepsTaken).toBe(2)
  expect(frame('extend').position.stepsTaken).toBe(1)
  expect(frame('finish').position.stepsTaken).toBe(0)
  expect(game.filter((f) => f.reply)).toHaveLength(3)
  expect(useGame.getState()).toBe(before)
})

it('counts the four connected squares behind mixed walls, including the occupied square', () => {
  const { position, preview } = frame('close')
  expect(position.board[2][0].wallTop).toBe('B')
  expect(preview!.board[2][1].wallLeft).toBe('R')
  for (const s of [position, preview!]) expect(checkGameEnd(s.board, s.players).score.R).toBe(0)
  const { board, players } = frame('count').position
  expect(board[2][1].wallTop).toBe('R')
  expect(board[2][1].wallLeft).toBeNull()
  expect(checkGameEnd(board, players)).toMatchObject({ finished: false, score: { R: 4, B: 0 } })
  const territory = getTerritoryMap(board)
  expect(territory.slice(0, 2).map((row) => row.slice(0, 2))).toEqual([
    ['R', 'R'],
    ['R', 'R'],
  ])
  expect(territory[2][1]).toBeNull()
  expect(board[1][1].stone).toBe('R')
})

it('keeps both stones mobile and shows why only the outside stone reaches the center', () => {
  expect(frame('expand').preview!.legal).toEqual(new Set(['0,0', '0,1', '1,0']))
  expect(frame('advance').position.legal.has('1,3')).toBe(true)
  const { board, players } = frame('pause').position
  expect(board[4][1].wallTop).toBe('R')
  expect(checkGameEnd(board, players).score).toEqual({ R: 4, B: 0 })
})

it('shows all five turns in order before the player gets the last decision', () => {
  const { step, position } = frame('pause')
  if (step.type !== 'sequence') throw Error('Missing sequence')
  let previous = position
  expect(step.moves.map((m) => m.side)).toEqual(['B', 'R', 'B', 'R', 'B'])
  for (const { side, trace, position: next } of step.moves) {
    const from = trace.path[0]
    const to = trace.path[trace.path.length - 1]
    expect(previous.turn).toBe(side)
    expect(previous.board[from.y][from.x].stone).toBe(side)
    expect(next.board[to.y][to.x].stone).toBe(side)
    expect(trace.wall).toBeDefined()
    expect(next.phase).toBe('playing')
    previous = next
  }
  expect(previous).toBe(frame('stay').position)
})

it('compares an open passage with a real endgame and adds both red regions', () => {
  const { position, preview } = frame('finish')
  for (const s of [position, preview!]) {
    expect(checkGameEnd(s.board, s.players)).toMatchObject({
      finished: false,
      score: { R: 4, B: 0 },
    })
  }
  expect(frame('done').position.result).toEqual({
    finished: true,
    score: { R: 28, B: 21 },
    largest: { R: 24, B: 21 },
    winner: 'R',
    decidedBy: 'total',
  })
})

it('has chapter, step, answer and preview copy in every language', () => {
  for (const {
    translation: { lesson },
  } of languages) {
    for (const { name, chapter, preview } of frames) {
      expect(lesson.chapters[chapter]).toBeTruthy()
      expect(lesson).toHaveProperty(name + '.title')
      expect(lesson).toHaveProperty(name + '.body')
      if (preview) expect(lesson).toHaveProperty(name + '.retry')
    }
    expect(lesson.count.hint1).not.toEqual(lesson.count.hint3)
  }
})
