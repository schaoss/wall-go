import { BOARD_SIZE as n, type Cell, type WallDir } from '@/lib/types'

export const size = n * n
export const unreachable = size + 1

const up = 1,
  down = 2,
  left = 4,
  right = 8
// The bit on this square, the offset to its neighbor and the opposing bit.
export const edges: Record<WallDir, [number, number, number]> = {
  top: [up, -n, down],
  bottom: [down, n, up],
  left: [left, -1, right],
  right: [right, 1, left],
}

// Scratch space belongs to a single search. Stones seed distance fields but
// do not block the flow of territory across open edges.
export function distanceGrid() {
  const open = new Uint8Array(size)
  const queue = new Uint8Array(size)
  function load(board: Cell[][]) {
    open.fill(0)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x
        const c = board[y][x]
        if (x && !c.wallLeft) {
          open[i] |= left
          open[i - 1] |= right
        }
        if (y && !c.wallTop) {
          open[i] |= up
          open[i - n] |= down
        }
      }
  }
  function distances(sources: number[], d: Uint8Array) {
    d.fill(unreachable)
    let end = 0
    for (const i of sources) {
      d[i] = 0
      queue[end++] = i
    }
    for (let j = 0; j < end; j++) {
      const i = queue[j],
        next = d[i] + 1,
        mask = open[i]
      if (mask & up && d[i - n] === unreachable) {
        d[i - n] = next
        queue[end++] = i - n
      }
      if (mask & down && d[i + n] === unreachable) {
        d[i + n] = next
        queue[end++] = i + n
      }
      if (mask & left && d[i - 1] === unreachable) {
        d[i - 1] = next
        queue[end++] = i - 1
      }
      if (mask & right && d[i + 1] === unreachable) {
        d[i + 1] = next
        queue[end++] = i + 1
      }
    }
  }

  return { open, load, distances }
}
