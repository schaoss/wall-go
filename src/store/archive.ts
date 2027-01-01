import type { HistoryFrame, RecordedPlay } from '@/lib/types'
import type { GameResult } from '@/utils/game'
import {
  humanColor,
  readConfig,
  recordHeader,
  replay,
  type MatchConfig,
  type RecordHeader,
} from './savedGame'

export const HISTORY_KEY = 'wallgo.history'
const LIMIT = 50

export interface ArchivedMatch {
  id: string
  finishedAt: number
  config: MatchConfig
  plays: RecordedPlay[]
  result: GameResult
}

type StoredMatch = RecordHeader & Pick<ArchivedMatch, 'id' | 'finishedAt' | 'plays'>

function records(): StoredMatch[] {
  const raw = localStorage.getItem(HISTORY_KEY)
  if (!raw) return []
  const entries = JSON.parse(raw)
  if (!Array.isArray(entries)) throw new Error('Unrecognized history')
  return entries.slice(0, LIMIT)
}

export function readArchive(): ArchivedMatch[] {
  const matches: ArchivedMatch[] = []
  try {
    for (const entry of records()) {
      if (!entry) continue
      const { id, finishedAt, plays } = entry
      const config = readConfig(entry)
      if (
        !config ||
        typeof id !== 'string' ||
        !id ||
        matches.some((g) => g.id === id) ||
        !Number.isSafeInteger(finishedAt) ||
        finishedAt < 0 ||
        finishedAt > 8640000000000000
      )
        continue
      // Never trust a stored score. Rebuild it with the original rules.
      const frames = replay(plays, humanColor(config), config.count)
      const result = frames?.[frames.length - 1].result
      if (result?.finished) matches.push({ id, finishedAt, plays, config, result })
    }
  } catch {
    // Storage may be blocked or contain a malformed history.
  }
  return matches
}

export function addArchived({ id, finishedAt, config, plays }: ArchivedMatch) {
  try {
    const entry: StoredMatch = { ...recordHeader(config), id, finishedAt, plays }
    const next = [entry, ...records().filter((game) => game?.id !== id)].slice(0, LIMIT)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function removeArchived(id: string) {
  try {
    const next = records().filter((game) => game?.id !== id)
    if (!next.length) return clearArchive()
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export function clearArchive() {
  try {
    localStorage.removeItem(HISTORY_KEY)
    return true
  } catch {
    return false
  }
}

// A setup placement is a turn. During play, group movement with the wall,
// even when the following turn belongs to the same player after a skip.
export function reviewFrames({ plays, config }: ArchivedMatch) {
  const frames = replay(plays, humanColor(config), config.count)
  if (!frames) return []
  const turns: { position: HistoryFrame; plays: RecordedPlay[] }[] = [
    { position: frames[0], plays: [] },
  ]
  let start = 0
  for (let i = 1; i < frames.length; i++) {
    if (frames[i].stepsTaken) continue
    turns.push({ position: frames[i], plays: plays.slice(start, i) })
    start = i
  }
  return turns
}
