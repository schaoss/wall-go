export const BOARD_SIZE = 7 as const
export const TURN_MS = 90000
export const ALL_PLAYERS = ['R', 'B', 'G', 'Y'] as const
export type Player = (typeof ALL_PLAYERS)[number]
export const PLAYER_LIST: readonly Player[] = ALL_PLAYERS.slice(0, 2)
export type PlayerCount = 2 | 3 | 4
export type PlayerCounts = { R: number; B: number; G?: number; Y?: number }
export interface Pos {
  x: number
  y: number
}

export interface Cell {
  stone: Player | null // stone
  wallTop: Player | null // top wall
  wallLeft: Player | null // left wall
}

export type GameMode = 'pvp' | 'ai'
export type AiSide = 'R' | 'B'
export const AI_LEVELS = ['beginner', 'easy', 'middle', 'hard'] as const
export type AiLevel = (typeof AI_LEVELS)[number]
export type Seat =
  | { side: Player; controller: 'human' }
  | { side: Player; controller: 'ai'; level: AiLevel }
export type Seats = readonly Seat[]
export const budgets = { beginner: 500, easy: 1000, middle: 2000, hard: 3500 } satisfies Record<
  AiLevel,
  number
>
export type Phase = 'selecting' | 'placing' | 'playing' | 'finished'
export type WallDir = 'top' | 'left' | 'right' | 'bottom'
export const STONES_PER_PLAYER = 4 as const
export const WallDirArray = ['top', 'left', 'right', 'bottom'] as const

// Shared action type for both player and AI
export interface PlayerAction {
  type: 'place' | 'move' | 'wall'
  from?: Pos // only needed in 'playing' phase
  pos: Pos // target position (move: to, wall: wall position, place: placement)
  dir?: WallDir
  breakWall?: boolean // move one step across a wall and remove it
  followUp?: PlayerAction // A complete move ends with a wall. Mixed break paths include both steps.
}

export interface GameSnapshot {
  board: Cell[][]
  turn: Player
  selected?: Pos
  legal: Set<string>
  stepsTaken: number
  phase: Phase
  players: Player[]
  stonesLimit: number
  stonesPlaced: PlayerCounts
  breaksUsed: Player[]
  result?: import('@/utils/game').GameResult
  skipReason?: string
}

// Presentation history stays out of Worker inputs and the search tree.
export interface HistoryFrame extends GameSnapshot {
  aiTrail: import('@/utils/aiTrace').AiTrace[]
}

export interface RecordedPlay {
  side: Player
  action: PlayerAction
  automatic: boolean
  source?: 'manual' | 'ai' | 'timeout' | 'fallback' // Required in v3.
}

export interface State extends HistoryFrame {
  lastPlay?: RecordedPlay
  // The past ends at _history.length. Redo keeps the remaining actions.
  record: RecordedPlay[]
  placeStone: (pos: Pos) => void
  selectStone: (pos: Pos) => void
  moveTo: (to: Pos) => void
  buildWall: (pos: Pos, dir: WallDir) => void
  resetGame: (count?: PlayerCount, seats?: Seats) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  setPhase: (phase: Phase) => void
  turnId: number
  play: (action: PlayerAction, expectedTurn?: number, fallback?: boolean) => boolean
  _history: HistoryFrame[]
  _future: HistoryFrame[]
  seats: Seats
}
