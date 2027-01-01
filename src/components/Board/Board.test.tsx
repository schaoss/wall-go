import { fireEvent, render } from '@testing-library/react'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { beforeAll, expect, it, vi } from 'vitest'
import { boards, boardStyles } from '@/lib/boardStyles'
import { makeInitialState } from '@/store/gameState'
import { Artwork } from './Artwork'
import Board from './Board'

const i18n = createInstance()
beforeAll(async () => {
  await i18n.init({ lng: 'cimode' })
})

function enclosed() {
  const position = makeInitialState(4)
  position.phase = 'playing'
  position.turn = 'G'
  const { board } = position
  board[3][3] = { stone: 'G', wallLeft: 'Y', wallTop: 'Y' }
  board[3][4].wallLeft = 'Y'
  board[4][3].wallTop = 'G'
  board[0][0].stone = 'Y'
  return position
}

it('allows keyboard selection of a sealed stone only while a break is legal', () => {
  const position = enclosed()
  const selectStone = vi.fn()
  const view = (used: boolean) => (
    <I18nextProvider i18n={i18n}>
      <Board
        keyboard
        position={{ ...position, breaksUsed: used ? ['G'] : [] }}
        selectStone={selectStone}
      />
    </I18nextProvider>
  )
  const { getByRole, rerender } = render(view(false))
  const cell = getByRole('gridcell', { name: /^D4 · multi.green/ })
  expect(cell.getAttribute('aria-label')).toContain('game.wall.left multi.yellow')
  expect(getByRole('button', { name: 'multi.yellow A7' }).hasAttribute('disabled')).toBe(true)
  fireEvent.keyDown(cell, { key: 'Enter' })
  expect(selectStone).toHaveBeenCalledWith({ x: 3, y: 3 })

  rerender(view(true))
  expect(getByRole('button', { name: 'multi.green D4' }).hasAttribute('disabled')).toBe(true)
  fireEvent.keyDown(cell, { key: 'Enter' })
  expect(selectStone).toHaveBeenCalledOnce()
})

it.each(boardStyles)('draws distinct stones and plain colored walls on the %s board', (style) => {
  const { board } = enclosed()
  board[0][1].stone = 'B'
  board[0][2].stone = 'R'
  board[0][1].wallLeft = 'B'
  board[0][2].wallLeft = 'R'
  board[1][0].wallTop = 'Y'
  board[1][1].wallTop = 'B'
  const { container } = render(<Artwork board={board} style={style} />)
  expect(container.querySelector('.disc[data-player=R] circle')).toBeTruthy()
  const symbols = new Set<string>()
  for (const side of ['B', 'G', 'Y'] as const) {
    const shape = container.querySelector(`.disc[data-player="${side}"] path`)!.getAttribute('d')!
    if (side === 'B') expect(shape).toBe('M-25 -25H25V25H-25Z')
    if (side === 'Y') expect(shape).toBe('M0 -33L33 0L0 33L-33 0Z')
    symbols.add(shape)
    expect(container.querySelector(`rect[fill="${boards[style].land[side]}"]`)).toBeTruthy()
  }
  expect(symbols.size).toBe(3)
  for (const side of ['R', 'B', 'G', 'Y'] as const) {
    const walls = container.querySelectorAll(`.wall[data-player="${side}"]`)
    expect(walls.length).toBeGreaterThan(0)
    for (const wall of walls) {
      expect(wall.childElementCount).toBe(1)
      const line = wall.firstElementChild!
      expect([line.getAttribute('fill'), line.getAttribute('stroke')]).toContain(
        boards[style][side],
      )
    }
  }
})
