import { budgets, type AiLevel, type GameSnapshot, type PlayerAction } from '@/lib/types'
import { legalTurns, applyAction } from '@/utils/rules'
import { positionScorer, WIN } from './evaluation'

interface Candidate {
  action: PlayerAction
  state?: GameSnapshot
  score: number
}

export function choose(
  s: GameSnapshot,
  level: AiLevel,
  random = Math.random,
  limit = budgets[level] * 0.75,
) {
  const deadline = performance.now() + limit
  const actions = legalTurns(s)
  const pick = (length: number) => Math.floor(random() * length)
  let best: PlayerAction | undefined = actions[pick(actions.length)]
  let depth = 0
  const report = (timedOut = false) => ({ action: best, depth, timedOut })
  if (!best) return report()
  // Keep the previous three-ply search intact at Medium. At Hard, inspect
  // two additional first moves and one more reply / counter-reply pair.
  const { width, depthLimit } =
    level === 'hard' ? { width: 10, depthLimit: 5 } : { width: 8, depthLimit: 3 }
  const stop = Symbol()
  function check() {
    if (performance.now() >= deadline) throw stop
  }
  // Cache ordered child lists, never alpha-beta bounds. Keep only the beam.
  const cache = new Map<string, Candidate[]>()
  function candidates(state: GameSnapshot, width: number, choices?: PlayerAction[]) {
    const key =
      state.turn +
      state.phase +
      state.board
        .map((row) =>
          row
            .map((c) =>
              String.fromCharCode(
                65 +
                  Number(!!c.wallTop) +
                  2 * Number(!!c.wallLeft) +
                  (c.stone === 'R' ? 4 : c.stone === 'B' ? 8 : 0),
              ),
            )
            .join(''),
        )
        .join('')
    const cached = cache.get(key)
    if (cached) return cached
    const children: Candidate[] = []
    const score = positionScorer(state)
    for (const action of choices ?? legalTurns(state)) {
      check()
      children.push({ action, score: score(action) })
    }
    const sign = state.turn === 'R' ? 1 : -1
    children.sort((a, b) => sign * (b.score - a.score))
    const top = children.slice(0, width)
    cache.set(key, top)
    return top
  }
  function search(
    parent: GameSnapshot,
    node: Candidate,
    remaining: number,
    alpha: number,
    beta: number,
  ): number {
    check()
    if (!remaining || Math.abs(node.score) === WIN) return node.score
    // Score all siblings cheaply, but only allocate a snapshot when searching deeper.
    const state = (node.state ??= applyAction(parent, node.action)!)
    if (state.result) return node.score
    const max = state.turn === 'R'
    let value = max ? -Infinity : Infinity
    for (const child of candidates(state, 4)) {
      const v = search(state, child, remaining - 1, alpha, beta)
      value = max ? Math.max(v, value) : Math.min(v, value)
      if (max) alpha = Math.max(alpha, value)
      else beta = Math.min(beta, value)
      if (alpha >= beta) break
    }
    return value
  }
  try {
    if (level === 'beginner') {
      const sample = Array.from({ length: 4 }, () => actions[pick(actions.length)])
      best = candidates(s, 1, sample)[0].action
      depth = 1
      return report()
    }
    const root = candidates(s, width, actions)
    best = root[0].action
    depth = 1
    if (level === 'easy') {
      const close = root.filter((node) => Math.abs(node.score - root[0].score) < 3)
      best = close[pick(close.length)].action
      return report()
    }
    if (Math.abs(root[0].score) === WIN) return report()
    const max = s.turn === 'R'
    for (let target = 2; target <= depthLimit; target++) {
      let value = max ? -Infinity : Infinity
      let choice: PlayerAction = best
      for (const node of root) {
        const score = search(s, node, target - 1, max ? value : -Infinity, max ? Infinity : value)
        if (max ? score > value : score < value) {
          value = score
          choice = node.action
        }
      }
      // Commit only after the entire iteration, even when the deeper score is worse.
      best = choice
      depth = target
      if (Math.abs(value) === WIN) break
    }
  } catch (error) {
    if (error !== stop) throw error
    return report(true)
  }
  return report()
}
