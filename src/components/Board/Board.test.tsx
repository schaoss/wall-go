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

it.each(boardStyles)('matches stone and wall symbols on the %s board', (style) => {
  const { container } = render(<Artwork board={enclosed().board} style={style} />)
  const symbols = new Set<string>()
  for (const side of ['G', 'Y'] as const) {
    const shape = container.querySelector(`.disc[data-player="${side}"] path`)!.getAttribute('d')!
    symbols.add(shape)
    expect(container.querySelector(`.wall[data-player="${side}"] path[d="${shape}"]`)).toBeTruthy()
    expect(container.querySelector(`rect[fill="${boards[style].land[side]}"]`)).toBeTruthy()
  }
  expect(symbols.size).toBe(2)
})
