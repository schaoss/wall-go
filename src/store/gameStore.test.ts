import { seatsFor } from '@/store/seats'
import { act, renderHook } from '@testing-library/react'
import { useGame } from './index'
import { PLAYER_LIST, type Pos } from '@/lib/types'
import { beforeEach, describe, it, expect } from 'vitest'
import { placements } from '../test/fixtures'

beforeEach(() => {
  useGame.setState(useGame.getInitialState(), true)
})

function startPlay() {
  act(() => {
    for (const pos of placements) useGame.getState().placeStone(pos)
  })
}

describe('Game Store', () => {
  it('placeStone: 正確擺子與換手', () => {
    const { result } = renderHook(() => useGame())
    const pos: Pos = { x: 0, y: 0 }
    act(() => {
      result.current.placeStone(pos)
    })
    expect(result.current.board[0][0].stone).toBe(PLAYER_LIST[0])
    expect(result.current.turn).toBe(PLAYER_LIST[1])
    expect(result.current.phase).toBe('placing')
  })

  it('placeStone: 擺滿進入 playing', () => {
    const { result } = renderHook(() => useGame())
    startPlay()
    expect(result.current.board[0].slice(0, 4).map((c) => c.stone)).toEqual(['R', 'B', 'B', 'R'])
    expect(result.current.turn).toBe('R')
    expect(result.current.phase).toBe('playing')
  })

  it('allows deselection only before movement, preserving the turn and history', () => {
    startPlay()
    const s = useGame.getState()
    const origin = { x: 0, y: 0 }
    const next = { x: 0, y: 1 }
    s.selectStone(origin)
    s.selectStone(origin)
    expect(useGame.getState().selected).toBeUndefined()
    expect(useGame.getState().legal.size).toBe(0)
    expect(useGame.getState()._history).toBe(s._history)
    s.selectStone(origin)
    s.moveTo(next)
    s.selectStone(next)
    expect(useGame.getState().selected).toEqual(next)
    expect(useGame.getState().turnId).toBe(s.turnId)
  })

  it('moveTo: 棋子移動與步數', () => {
    const { result } = renderHook(() => useGame())
    startPlay()
    act(() => {
      result.current.selectStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.moveTo({ x: 0, y: 1 })
    })
    expect(result.current.board[0][0].stone).toBe(null)
    expect(result.current.board[1][0].stone).toBe(PLAYER_LIST[0])
  })

  it('buildWall: 能建牆', () => {
    const { result } = renderHook(() => useGame())
    startPlay()
    act(() => {
      result.current.selectStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.buildWall({ x: 0, y: 0 }, 'bottom')
    })
    expect(result.current.board[1][0].wallTop).toBe(PLAYER_LIST[0])
  })

  it('undo/redo: 歷史紀錄正確', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.placeStone({ x: 1, y: 0 })
    })
    expect(result.current.canUndo).toBe(true)
    act(() => {
      result.current.undo()
    })
    expect(result.current.board[0][1].stone).toBe(null)
    act(() => {
      result.current.redo()
    })
    expect(result.current.board[0][1].stone).toBe(PLAYER_LIST[1])
  })

  it('resetGame: 清除上一局歷史', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.resetGame()
    })
    expect(result.current.board[0][0].stone).toBe(null)
    act(() => {
      result.current.undo()
    })
    expect(result.current.board[0][0].stone).toBeNull()
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
  })

  it('多步 undo/redo', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.placeStone({ x: 1, y: 0 })
    })
    act(() => {
      result.current.placeStone({ x: 2, y: 0 })
    })
    act(() => {
      result.current.undo()
    })
    act(() => {
      result.current.undo()
    })
    expect(result.current.board[0][0].stone).toBe(PLAYER_LIST[0])
    expect(result.current.board[0][1].stone).toBe(null)
    act(() => {
      result.current.redo()
    })
    expect(result.current.board[0][1].stone).toBe(PLAYER_LIST[1])
  })

  it('placeStone: 不可重複下子', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    expect(result.current.board[0][0].stone).toBe(PLAYER_LIST[0])
  })

  it('moveTo: 非法移動不會改變狀態', () => {
    const { result } = renderHook(() => useGame())
    startPlay()
    act(() => {
      result.current.selectStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.moveTo({ x: 6, y: 6 })
    })
    expect(result.current.board[0][0].stone).toBe(PLAYER_LIST[0])
    expect(result.current.board[6][6].stone).toBe(null)
  })

  it('buildWall: 非法建牆不會改變狀態', () => {
    const { result } = renderHook(() => useGame())
    startPlay()
    act(() => {
      result.current.selectStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.buildWall({ x: 0, y: 0 }, 'top')
    })
    act(() => {
      result.current.buildWall({ x: 0, y: 0 }, 'top')
    })
    expect(result.current.board[0][0].wallTop).toBeNull()
    expect(result.current.turn).toBe('R')
    act(() => result.current.buildWall({ x: 0, y: 0 }, 'bottom'))
    expect(result.current.board[1][0].wallTop).toBe('R')
    expect(result.current.turn).toBe('B')
  })

  it('遊戲結束後操作無效', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.setPhase('finished')
    })
    act(() => {
      result.current.placeStone({ x: 1, y: 0 })
    })
    expect(result.current.board[0][1].stone).toBe(null)
  })

  it('undo/redo 邊界不可再操作', () => {
    const { result } = renderHook(() => useGame())
    expect(result.current.canUndo).toBe(false)
    act(() => {
      result.current.undo()
    })
    expect(result.current.canUndo).toBe(false)
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      result.current.undo()
    })
    expect(result.current.canUndo).toBe(false)
    act(() => {
      result.current.redo()
    })
    expect(result.current.canRedo).toBe(false)
  })

  it('undo 時應跳過 AI 回合', () => {
    const { result } = renderHook(() => useGame())
    act(() => {
      result.current.resetGame(2, seatsFor({ mode: 'ai', side: 'B', level: 'middle' }))
    })
    act(() => {
      result.current.placeStone({ x: 0, y: 0 })
    })
    act(() => {
      const ai = useGame.getState()
      expect(ai.play({ type: 'place', pos: { x: 1, y: 0 } }, ai.turnId)).toBe(true)
      const second = useGame.getState()
      expect(second.play({ type: 'place', pos: { x: 2, y: 0 } }, second.turnId)).toBe(true)
    })
    act(() => {
      result.current.undo()
    })
    expect(result.current.board[0][0].stone).toBe(null)
    act(() => result.current.redo())
    expect(result.current.board[0][2].stone).toBe('B')
    expect(result.current.turn).toBe('R')
  })
})
