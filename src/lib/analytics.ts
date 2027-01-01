import type { GameMode, GameSnapshot, Player, Seats } from './types'
import { aiLevel, seatsFor, type MatchConfig } from '@/store/seats'

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, fields: Record<string, string | number>) => void
  }
}

type Event =
  | 'game_start'
  | 'game_resume'
  | 'game_complete'
  | 'game_abandon'
  | 'game_restart'
  | 'ai_timeout'
  | 'rules_open'
  | 'guide_link_click'
  | 'mode_select'
  | 'setup_cancel'
  | 'first_human_action'
  | 'tutorial_retry'
  | 'tutorial_exit'
  | 'tutorial_resume'
  | 'tutorial_start'
  | 'tutorial_complete'

function send(name: Event, fields: Record<string, string | number>) {
  try {
    window.gtag?.('event', name, {
      ...fields,
      ui_language: document.documentElement.lang,
      funnel_version: 2,
    })
  } catch {
    // Analytics is optional even when a blocker replaces gtag.
  }
}

export function guideClick(link: HTMLAnchorElement) {
  const action = link.dataset.guideLink
  if (!action || !['home', 'modes', 'tutorial'].includes(action)) return
  const placement = link.closest('header')
    ? 'header'
    : link.closest('.guide-intro')
      ? 'intro'
      : 'bottom'
  send('guide_link_click', { action, placement })
}

export function chooseMode(mode: GameMode) {
  send('mode_select', { mode })
}

export function cancelSetup() {
  send('setup_cancel', { mode: 'ai' })
}

export function tutorialEvent(event: Extract<Event, `tutorial_${string}`>, chapter: string) {
  send(event, { chapter })
}

export function openRules() {
  send('rules_open', { screen: 'menu' })
}

export interface MatchProgress {
  elapsed: number
  humanAction: boolean
  aiTurns: number
  aiTimeouts: number
  humanTimeouts: number
  fallbacks: number
}

// Per game, including resumed sessions. No board, coordinates or identifiers.
export class GameEvents {
  private startTime?: number
  private ended = false
  private humanAction = false
  private aiTurns = 0
  private aiTimeouts = 0
  private humanTimeouts = 0
  private fallbacks = 0
  private fields: Record<string, string | number>
  private seats: Seats
  constructor(config: MatchConfig) {
    const { mode, level, side, count = 2 } = config
    this.seats = seatsFor(config)
    this.fields =
      mode === 'ai' && level && side ? { mode, ai_level: level, ai_side: side } : { mode }
    if (count > 2) this.fields.player_count = count
  }
  start(saved?: MatchProgress) {
    if (this.startTime !== undefined) return
    this.restore(saved)
    send(saved ? 'game_resume' : 'game_start', this.fields)
  }
  private restore(saved?: MatchProgress) {
    this.startTime = Date.now() - (saved?.elapsed ?? 0)
    this.humanAction = saved?.humanAction ?? false
    this.aiTurns = saved?.aiTurns ?? 0
    this.aiTimeouts = saved?.aiTimeouts ?? 0
    this.humanTimeouts = saved?.humanTimeouts ?? 0
    this.fallbacks = saved?.fallbacks ?? 0
  }
  snapshot(): MatchProgress {
    return {
      elapsed: Math.max(0, Date.now() - (this.startTime ?? Date.now())),
      humanAction: this.humanAction,
      aiTurns: this.aiTurns,
      aiTimeouts: this.aiTimeouts,
      humanTimeouts: this.humanTimeouts,
      fallbacks: this.fallbacks,
    }
  }
  excludePause(ms: number) {
    if (this.startTime !== undefined) this.startTime += ms
  }
  discard(saved: MatchProgress, state: GameSnapshot) {
    this.restore(saved)
    this.end(state)
  }
  detach() {
    this.ended = true
  }
  played(side: Player, automatic: boolean) {
    if (this.ended) return
    if (aiLevel(this.seats, side)) this.aiTurns++
    else if (automatic) this.humanTimeouts++
    else if (!this.humanAction) {
      this.humanAction = true
      send('first_human_action', this.fields)
    }
  }
  fallback() {
    if (!this.ended) this.fallbacks++
  }
  private progress(s: GameSnapshot) {
    return {
      ...this.fields,
      phase: s.phase,
      has_human_action: Number(this.humanAction),
      ai_turns: this.aiTurns,
      ai_timeouts: this.aiTimeouts,
      human_timeouts: this.humanTimeouts,
      fallback_count: this.fallbacks,
      duration_sec: Math.max(0, Math.floor((Date.now() - (this.startTime ?? Date.now())) / 1000)),
    }
  }
  rules(s: GameSnapshot) {
    send('rules_open', { ...this.fields, screen: 'game', phase: s.phase })
  }
  timeout(s: GameSnapshot) {
    if (this.ended) return
    this.aiTimeouts++
    send('ai_timeout', this.progress(s))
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
        ...(result.score.G !== undefined && { green_score: result.score.G }),
        ...(result.score.Y !== undefined && { yellow_score: result.score.Y }),
      })
    } else send('game_abandon', this.progress(s))
  }
  restart(s: GameSnapshot) {
    this.end(s)
    send('game_restart', { ...this.fields, has_human_action: Number(this.humanAction) })
    this.startTime = undefined
    this.ended = false
    this.start()
  }
}
