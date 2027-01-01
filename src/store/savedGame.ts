import {
  AI_LEVELS,
  BOARD_SIZE,
  PLAYER_LIST,
  TURN_MS,
  type HistoryFrame,
  type Pos,
  type RecordedPlay,
  type State,
  type Seats,
} from '@/lib/types'
import type { MatchProgress } from '@/lib/analytics'
import { readPreference } from '@/lib/preferences'
import { select } from '@/utils/rules'
import { same } from '@/utils/move'
import { aiLevel, configFor, seatsFor, type MatchConfig } from './seats'
import { validPos, validPlay } from './validation'
import { advanceFrame, history } from './index'
import { makeInitialState } from './gameState'

export type { MatchConfig } from './seats'

export const SAVE_KEY = 'wallgo.match'
const RULES = 'classic-2p-v1'
// Each break reopens one edge, allowing at most one extra complete turn.
const EDGES = 2 * BOARD_SIZE * (BOARD_SIZE - 1)

export type RecordHeader =
  | { version: 1; rules: typeof RULES; config: MatchConfig }
  | { version: 2 | 3; rules: 'local-3p-v1' | 'local-4p-v1'; seats: Seats }

export function recordHeader(config: MatchConfig): RecordHeader {
  if (!config.count || config.count === 2) return { version: 1, rules: RULES, config }
  return {
    version: config.seats ? 3 : 2,
    rules: config.count === 3 ? 'local-3p-v1' : 'local-4p-v1',
    seats: seatsFor(config),
  }
}

export function readConfig(data: RecordHeader): MatchConfig | null {
  if (data.version === 1 && data.rules === RULES) {
    const c = data.config
    if (
      !c ||
      c.seats !== undefined ||
      !['ai', 'pvp'].includes(c.mode) ||
      !AI_LEVELS.includes(c.level) ||
      !PLAYER_LIST.includes(c.side) ||
      (c.count !== undefined && c.count !== 2)
    )
      return null
    return { mode: c.mode, level: c.level, side: c.side }
  }
  if (data.version !== 2 && data.version !== 3) return null
  const count = data.rules === 'local-3p-v1' ? 3 : data.rules === 'local-4p-v1' ? 4 : null
  if (!Array.isArray(data.seats) || data.seats.length !== count) return null
  const config = configFor(data.seats)
  if (!config || (data.version === 3) !== !!config.seats) return null
  return config
}

type Save = RecordHeader & {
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
    ...recordHeader(config),
    plays: state.record,
    cursor: state._history.length,
    selections: [...state._history, state, ...state._future].map((frame) => frame.selected ?? null),
    remainingMs,
    runningSince: paused ? undefined : Date.now(),
    progress,
  } satisfies Save)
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

function withSelection(frame: HistoryFrame, pos: Pos | undefined, seats: Seats) {
  if (frame.stepsTaken) return same(frame.selected, pos) ? frame : null
  if (pos === undefined) return frame
  if (!validPos(pos) || aiLevel(seats, frame.turn)) return null
  const selection = select(frame, pos)
  return selection && { ...frame, ...selection }
}

// Check every action, including redo, before changing the live store. No board
// cells, legal moves, Worker IDs or executable store methods come from storage.
export function replay(plays: RecordedPlay[], config: MatchConfig) {
  const count = config.count ?? 2
  const seats = seatsFor(config)
  const maxPlays = count * 2 + 3 * (EDGES + (count > 2 ? count : 0))
  if (!Array.isArray(plays) || plays.length > maxPlays) return null
  const frames: HistoryFrame[] = []
  let frame: HistoryFrame = { ...makeInitialState(count), aiTrail: [] }
  for (const play of plays) {
    if (!validPlay(frame, play, seats)) return null
    const next = advanceFrame(frame, play, seats)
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
    const config = readConfig(data)
    const { plays, cursor, selections, remainingMs, runningSince, progress } = data
    if (
      !config ||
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
    const seats = seatsFor(config)
    const frames = replay(plays, config)
    if (!frames || frames[frames.length - 1].phase === 'finished') return null
    // An AI turn is atomic. A pending computer can only be at the tip
    // of the log, otherwise starting its Worker would discard recorded redo.
    if (config.seats && cursor < plays.length && aiLevel(seats, frames[cursor].turn)) return null
    // Undo, reselection and redo can change a frame's selected stone independently
    // of the recorded action. Keep these UI choices separate from the replay.
    for (let i = 0; i < frames.length; i++) {
      const frame = withSelection(frames[i], selections[i] ?? undefined, seats)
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
        ...history(frames.slice(0, cursor), frames.slice(cursor + 1), seats),
        record: plays,
        seats,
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
