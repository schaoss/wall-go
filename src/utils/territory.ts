// src/utils/territory.ts
import type { Player, Cell } from '@/lib/types'
import { floodRegions } from './region'

// 回傳每格領地歸屬（純淨區域才標記，否則為 null）
export function getTerritoryMap(board: Cell[][]): (Player | null)[][] {
  const BOARD_SIZE = board.length
  const territory = Array.from({ length: BOARD_SIZE }, () =>
    Array<Player | null>(BOARD_SIZE).fill(null),
  )
  for (const { owner, cells } of floodRegions(board)) {
    if (!owner) continue
    for (const { x, y } of cells) territory[y][x] = owner
  }
  return territory
}
