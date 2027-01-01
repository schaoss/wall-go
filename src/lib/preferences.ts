import { AI_LEVELS, type AiLevel } from './types'

// A blocked or full storage area should never prevent a game from starting.
export function readPreference(key: string) {
  try {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writePreference(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The in-memory setting still works for this visit.
  }
}

const duelKey = 'wallgo.duelLevel'
export function duelLevel(): AiLevel {
  const stored = readPreference(duelKey)
  return AI_LEVELS.find((level) => level === stored) ?? 'middle'
}

export function rememberDuelLevel(level: AiLevel) {
  writePreference(duelKey, level)
}
