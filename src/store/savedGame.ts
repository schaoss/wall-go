import {
  AI_LEVELS,
  BOARD_SIZE,
  PLAYER_LIST,
  TURN_MS,
  WallDirArray,
  type AiLevel,
  type GameMode,
  type HistoryFrame,
  type Player,
  type PlayerAction,
  type Pos,
  type RecordedPlay,
  type State,
} from '@/lib/types'
import type { MatchProgress } from '@/lib/analytics'
import { readPreference } from '@/lib/preferences'
import { select } from '@/utils/rules'
import { same } from '@/utils/move'
import { advanceFrame, history } from './index'
import { makeInitialState } from './gameState'

export const SAVE_KEY = 'wallgo.match'
const RULES = 'classic-2p-v1'
// Four extra stones, then at most two steps and one wall per interior edge.
const MAX_PLAYS = 4 + 3 * 2 * BOARD_SIZE * (BOARD_SIZE - 1)

export interface MatchConfig {
  mode: GameMode
  level: AiLevel
  side: Player // Computer color, ignored in local games.
}

interface Save {
  version: 1
  rules: typeof RULES
  config: MatchConfig
  plays: RecordedPlay[]
  cursor: number
  selections: (Pos | null)[]
  remainingMs: number
  runningSince?: number
  progress: MatchProgress
}

export function encodeGame(
  state: State,
  config: MatchConfig,
  remainingMs: number,
  paused: boolean,
  progress: MatchProgress,
) {
  return JSON.stringify({
    version: 1,
    rules: RULES,
    config,
    plays: state.record,
    cursor: state._history.length,
    selections: [...state._history, state, ...state._future].map((frame) => frame.selected ?? null),
    remainingMs,
    runningSince: paused ? undefined : Date.now(),
    progress,
  } satisfies Save)
}

function validPos(p: Pos) {
  return !!p && [p.x, p.y].every((n) => Number.isInteger(n) && n >= 0 && n < BOARD_SIZE)
}

function validAction(a: PlayerAction, automatic: boolean): boolean {
  if (!a || !validPos(a.pos)) return false
  if (a.type === 'place') return !a.followUp && !a.dir && !a.from
  if (a.type === 'wall') return !a.followUp && !!a.dir && WallDirArray.includes(a.dir)
  if (a.type !== 'move' || !a.from || !validPos(a.from) || a.dir) return false
  if (!automatic) return a.followUp === undefined
  const wall = a.followUp
  return wall?.type === 'wall' && same(wall.pos, a.pos) && validAction(wall, true)
}

function validProgress(p: MatchProgress) {
  return (
    p &&
    typeof p.humanAction === 'boolean' &&
    [p.elapsed, p.aiTurns, p.aiTimeouts, p.humanTimeouts, p.fallbacks].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
}

function withSelection(frame: HistoryFrame, pos: Pos | undefined, humanSide: Player | null) {
  if (frame.stepsTaken) return same(frame.selected, pos) ? frame : null
  if (pos === undefined) return frame
  if (!validPos(pos) || (humanSide && frame.turn !== humanSide)) return null
  const selection = select(frame, pos)
  return selection && { ...frame, ...selection }
}

// Check every action, including redo, before changing the live store. No board
// cells, legal moves, Worker IDs or executable store methods come from storage.
export function replay(plays: RecordedPlay[], humanSide: Player | null) {
  if (!Array.isArray(plays) || plays.length > MAX_PLAYS) return null
  const frames: HistoryFrame[] = []
  let frame: HistoryFrame = { ...makeInitialState(), aiTrail: [] }
  for (const play of plays) {
    if (
      !play ||
      play.side !== frame.turn ||
      typeof play.automatic !== 'boolean' ||
      !validAction(play.action, play.automatic)
    )
      return null
    const { action } = play
    const computer = humanSide && humanSide !== frame.turn
    if (computer && !play.automatic) return null
    if (!computer && action.type === 'move' && play.automatic) return null
    const next = advanceFrame(frame, play, humanSide)
    if (!next) return null
    frames.push(frame)
    frame = next
  }
  frames.push(frame)
  return frames
}

export function decodeGame(raw: string) {
  if (raw.length > 128 * 1024) return null
  try {
    const data: Save = JSON.parse(raw)
    const { config, plays, cursor, selections, remainingMs, runningSince, progress } = data
    if (
      data.version !== 1 ||
      data.rules !== RULES ||
      !config ||
      !['ai', 'pvp'].includes(config.mode) ||
      !AI_LEVELS.includes(config.level) ||
      !PLAYER_LIST.includes(config.side) ||
      !Array.isArray(selections) ||
      selections.length !== plays.length + 1 ||
      !Number.isInteger(cursor) ||
      cursor < 0 ||
      cursor > plays.length ||
      !Number.isInteger(remainingMs) ||
      remainingMs < 0 ||
      remainingMs > TURN_MS ||
      !validProgress(progress) ||
      (runningSince !== undefined && (!Number.isSafeInteger(runningSince) || runningSince < 0))
    )
      return null
    const humanSide: Player | null = config.mode === 'pvp' ? null : config.side === 'R' ? 'B' : 'R'
    const frames = replay(plays, humanSide)
    if (!frames || frames[frames.length - 1].phase === 'finished') return null
    // Undo, reselection and redo can change a frame's selected stone independently
    // of the recorded action. Keep these UI choices separate from the replay.
    for (let i = 0; i < frames.length; i++) {
      const frame = withSelection(frames[i], selections[i] ?? undefined, humanSide)
      if (!frame) return null
      frames[i] = frame
    }
    return {
      config,
      progress,
      remainingMs,
      runningSince,
      position: {
        ...frames[cursor],
        ...history(frames.slice(0, cursor), frames.slice(cursor + 1), humanSide),
        record: plays,
        humanSide,
        lastPlay: undefined,
      },
    }
  } catch {
    return null
  }
}

export type SavedGame = NonNullable<ReturnType<typeof decodeGame>>

export interface MatchStart {
  config: MatchConfig
  raw: string | null
  saved?: SavedGame
  replaced?: SavedGame
}

export function readSlot() {
  const raw = readPreference(SAVE_KEY)
  return { raw, saved: raw ? decodeGame(raw) : null }
}

// A stale tab must not overwrite or clear a newer game.
export class SaveSlot {
  private previous: string | null
  private stale = false
  constructor(raw: string | null) {
    this.previous = raw
  }
  isStale() {
    try {
      if (localStorage.getItem(SAVE_KEY) !== this.previous) this.stale = true
    } catch {
      // Unavailable storage still permits a match in memory.
    }
    return this.stale
  }
  write(raw: string | null) {
    try {
      if (localStorage.getItem(SAVE_KEY) !== this.previous) this.stale = true
      if (this.stale) return false
      if (raw === null) localStorage.removeItem(SAVE_KEY)
      else localStorage.setItem(SAVE_KEY, raw)
      this.previous = raw
      return true
    } catch {
      return false
    }
  }
}
