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

export function cancelSetup(level: AiLevel) {
  send('setup_cancel', { mode: 'ai', ai_level: level })
}

export function tutorialEvent(event: Extract<Event, `tutorial_${string}`>, chapter: string) {
  send(event, { chapter })
}

export function openRules() {
  send('rules_open', { screen: 'menu' })
}

// Per mounted game. No board, coordinates, identifiers or arbitrary user input.
export class GameEvents {
  private startTime?: number
  private ended = false
  private humanAction = false
  private aiTurns = 0
  private aiTimeouts = 0
  private humanTimeouts = 0
  private fallbacks = 0
  private fields: Record<string, string>
  constructor(mode: GameMode, level: AiLevel, side: Player) {
    this.fields = mode === 'ai' ? { mode, ai_level: level, ai_side: side } : { mode }
  }
  start() {
    if (this.startTime !== undefined) return
    this.startTime = Date.now()
    this.humanAction = false
    this.aiTurns = this.aiTimeouts = this.humanTimeouts = this.fallbacks = 0
    send('game_start', this.fields)
  }
  played(side: Player, automatic: boolean) {
    if (this.ended) return
    if (this.fields.ai_side === side) this.aiTurns++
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
