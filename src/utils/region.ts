import { BOARD_SIZE, type Cell, type Player, type Pos } from '@/lib/types'

export function squareName({ x, y }: Pos) {
  return String.fromCharCode(65 + x) + (BOARD_SIZE - y)
}

export interface Region {
  cells: Pos[]
  borderingCounts: Record<Player, number>
}

// Stones count as squares and never interrupt connectivity. Only walls do.
export function floodRegions(board: Cell[][]): Region[] {
  const n = board.length
  const seen = new Uint8Array(n * n)
  const regions: Region[] = []
  for (let start = 0; start < n * n; start++) {
    if (seen[start]) continue
    const cells: Pos[] = []
    const borderingCounts = { R: 0, B: 0 }
    function add(i: number) {
      if (!seen[i]) {
        seen[i] = 1
        cells.push({ x: i % n, y: Math.floor(i / n) })
      }
    }
    add(start)
    for (let i = 0; i < cells.length; i++) {
      const { x, y } = cells[i]
      const cell = board[y][x]
      if (cell.stone) borderingCounts[cell.stone]++
      const id = y * n + x
      if (x > 0 && !cell.wallLeft) add(id - 1)
      if (y > 0 && !cell.wallTop) add(id - n)
      if (x + 1 < n && !board[y][x + 1].wallLeft) add(id + 1)
      if (y + 1 < n && !board[y + 1][x].wallTop) add(id + n)
    }
    regions.push({ cells, borderingCounts })
  }
  return regions
}

export function getPosKey(pos: Pos) {
  return [pos.x, pos.y].join(',')
}
