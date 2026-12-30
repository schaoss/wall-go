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
