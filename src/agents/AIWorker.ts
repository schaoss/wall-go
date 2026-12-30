import { choose } from '@/ai/search'
import type { AiLevel, GameSnapshot } from '@/lib/types'

self.onmessage = ({ data }: MessageEvent<{ id: number; state: GameSnapshot; level: AiLevel }>) => {
  const { id, state, level } = data
  self.postMessage({ id, ...choose(state, level) })
}
