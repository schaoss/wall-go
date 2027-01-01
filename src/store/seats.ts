import {
  ALL_PLAYERS,
  AI_LEVELS,
  type AiLevel,
  type AiSide,
  type Player,
  type PlayerCount,
  type Seat,
  type Seats,
} from '@/lib/types'

type ClassicConfig = ({ mode: 'ai'; count?: 2 } | { mode: 'pvp'; count?: PlayerCount }) & {
  level: AiLevel
  side: AiSide
  seats?: never
}
type MixedConfig = {
  mode: 'ai'
  count: 3 | 4
  seats: Seats
  level?: never
  side?: never
}
export type MatchConfig = ClassicConfig | MixedConfig

export function seatsFor(config: MatchConfig): Seats {
  return (
    config.seats ??
    ALL_PLAYERS.slice(0, config.count ?? 2).map(
      (side): Seat =>
        config.mode === 'ai' && side === config.side
          ? { side, controller: 'ai', level: config.level }
          : { side, controller: 'human' },
    )
  )
}

export function aiLevel(seats: Seats, side: Player) {
  const seat = seats.find((s) => s.side === side)
  return seat?.controller === 'ai' ? seat.level : undefined
}

// Validate the same ordered list at Start and when reading a saved header.
export function configFor(seats: Seats): MatchConfig | null {
  const count = seats.length
  if (count !== 2 && count !== 3 && count !== 4) return null
  const active: Seat[] = []
  for (let i = 0; i < count; i++) {
    const seat = seats[i]
    if (seat?.side !== ALL_PLAYERS[i]) return null
    const { side, controller } = seat
    if (controller === 'human' && !('level' in seat)) active.push({ side, controller })
    else if (controller === 'ai' && AI_LEVELS.includes(seat.level))
      active.push({ side, controller, level: seat.level })
    else return null
  }
  if (!active.some((s) => s.controller === 'human')) return null
  const ai = active.find((s) => s.controller === 'ai')
  if (!ai) return { mode: 'pvp', level: 'middle', side: 'B', ...(count > 2 && { count }) }
  if (count === 2) return { mode: 'ai', level: ai.level, side: ai.side === 'R' ? 'R' : 'B' }
  return { mode: 'ai', count, seats: active }
}
