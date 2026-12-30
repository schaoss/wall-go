import type { AiLevel, GameMode, GameSnapshot, Player } from './types'

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, fields: Record<string, string | number>) => void
  }
}

type Event =
  | 'game_start'
  | 'game_complete'
  | 'game_abandon'
  | 'game_restart'
  | 'ai_timeout'
  | 'rules_open'
  | 'rules_cta'
  | 'tutorial_start'
  | 'tutorial_complete'

function send(name: Event, fields: Record<string, string | number>) {
  try {
    window.gtag?.('event', name, fields)
  } catch {
    // Analytics is optional even when a blocker replaces gtag.
  }
}

export function fromRules(action: 'tutorial' | 'play', language: string) {
  send('rules_cta', { action, language })
}

export function tutorialEvent(event: 'tutorial_start' | 'tutorial_complete', language: string) {
  send(event, { language })
}

export function openRules() {
  send('rules_open', { screen: 'menu' })
}

// Per mounted game. No board, coordinates, identifiers or arbitrary user input.
export class GameEvents {
  private startTime?: number
  private ended = false
  private fields: Record<string, string>
  constructor(mode: GameMode, level: AiLevel, side: Player) {
    this.fields = mode === 'ai' ? { mode, ai_level: level, ai_side: side } : { mode }
  }
  start() {
    if (this.startTime !== undefined) return
    this.startTime = Date.now()
    send('game_start', this.fields)
  }
  private progress(s: GameSnapshot) {
    return {
      ...this.fields,
      phase: s.phase,
      duration_sec: Math.max(0, Math.floor((Date.now() - (this.startTime ?? Date.now())) / 1000)),
    }
  }
  rules(s: GameSnapshot) {
    send('rules_open', { ...this.fields, screen: 'game', phase: s.phase })
  }
  timeout(s: GameSnapshot) {
    if (!this.ended) send('ai_timeout', this.progress(s))
  }
  end(s: GameSnapshot) {
    if (this.ended) return
    this.ended = true
    const result = s.result
    if (result?.finished) {
      send('game_complete', {
        ...this.progress(s),
        winner: result.winner ?? 'draw',
        decided_by: result.decidedBy ?? 'draw',
        red_score: result.score.R,
        blue_score: result.score.B,
      })
    } else send('game_abandon', this.progress(s))
  }
  restart(s: GameSnapshot) {
    this.end(s)
    send('game_restart', this.fields)
    this.startTime = undefined
    this.ended = false
    this.start()
  }
}
