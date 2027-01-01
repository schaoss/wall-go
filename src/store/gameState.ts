import {
  BOARD_SIZE,
  ALL_PLAYERS,
  STONES_PER_PLAYER,
  type PlayerCount,
  type Cell,
  type GameSnapshot,
} from '@/lib/types'
import { emptyCounts } from '@/utils/player'

export function createEmptyBoard(): Cell[][] {
  const emptyCell = (): Cell => ({
    stone: null,
    wallTop: null,
    wallLeft: null,
  })
  return Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, emptyCell))
}

export function set2PlayerDefaultBoard(board: Cell[][]): Cell[][] {
  // Red player starts at [1, 1] & [5, 5]
  // Blue player starts at [1, 5] & [5, 1]
  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if ((x === 1 && y === 1) || (x === 5 && y === 5)) {
        cell.stone = 'R'
      } else if ((x === 1 && y === 5) || (x === 5 && y === 1)) {
        cell.stone = 'B'
      } else {
        cell.stone = null
      }
    })
  })
  return board
}

export function makeInitialState(count: PlayerCount = 2): GameSnapshot {
  const players = ALL_PLAYERS.slice(0, count)
  const board = createEmptyBoard()
  if (count === 2) set2PlayerDefaultBoard(board)
  return {
    board,
    turn: players[0],
    selected: undefined,
    legal: new Set(),
    stepsTaken: 0,
    phase: 'placing',
    players,
    stonesLimit: count === 2 ? STONES_PER_PLAYER : 2,
    stonesPlaced: count === 2 ? { R: 2, B: 2 } : emptyCounts(players),
    breaksUsed: [],
    result: undefined,
    skipReason: undefined,
  }
}

export function snapshotFromState(state: GameSnapshot): GameSnapshot {
  return {
    board: state.board.map((row: Cell[]) => row.map((cell) => ({ ...cell }))),
    turn: state.turn,
    selected: state.selected ? { ...state.selected } : undefined,
    legal: new Set(state.legal),
    stepsTaken: state.stepsTaken,
    phase: state.phase,
    players: [...state.players],
    stonesLimit: state.stonesLimit,
    stonesPlaced: { ...state.stonesPlaced },
    breaksUsed: [...state.breaksUsed],
    result: state.result ? JSON.parse(JSON.stringify(state.result)) : undefined,
    skipReason: state.skipReason,
  }
}
