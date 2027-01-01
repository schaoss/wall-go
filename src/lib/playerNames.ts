import type { TFunction } from 'i18next'
import type { Player } from './types'

const colorKeys = { R: 'game.red', B: 'game.blue', G: 'multi.green', Y: 'multi.yellow' } as const
export function colorName(t: TFunction, player: Player) {
  return t(colorKeys[player])
}
