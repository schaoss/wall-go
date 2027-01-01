import type { TFunction } from 'i18next'
import type { Player, Seats } from './types'

const colorKeys = { R: 'game.red', B: 'game.blue', G: 'multi.green', Y: 'multi.yellow' } as const
export function colorName(t: TFunction, player: Player) {
  return t(colorKeys[player])
}

export function seatSummary(t: TFunction, seats: Seats) {
  return seats
    .map((seat, i) => {
      const who =
        seat.controller === 'ai' ? 'AI ' + t('menu.ai.levels.' + seat.level) : t('setup.human')
      return `${i + 1}P ${colorName(t, seat.side)} ${who}`
    })
    .join(' · ')
}
