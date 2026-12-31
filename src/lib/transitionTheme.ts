import { flushSync } from 'react-dom'
import { crossfade } from './crossfade'

export function transitionTheme(change: () => void, dismiss?: () => void) {
  if (dismiss) flushSync(dismiss)
  crossfade(() => flushSync(change))
}
