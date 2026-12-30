// WallButton component extracted from Cell.tsx
import clsx from 'clsx'
import type { WallDir, Player } from '@/lib/types'
import { useTranslation } from 'react-i18next'

interface WallButtonProps {
  dir: WallDir
  x: number
  y: number
  turn: Player
  onBuild: (dir: WallDir) => void
}

export default function WallButton({ dir, x, y, turn, onBuild }: WallButtonProps) {
  const { t } = useTranslation()
  const dirLabel = t('game.wall.' + dir)
  const horizontal = dir === 'top' || dir === 'bottom'
  const offset = {
    top: '-top-[11px]',
    bottom: '-bottom-[11px]',
    left: '-left-[11px]',
    right: '-right-[11px]',
  }
  const btnClass = horizontal
    ? 'left-1/2 -translate-x-1/2 w-[60%] h-[18px]'
    : 'top-1/2 -translate-y-1/2 h-[60%] w-[18px]'
  const divClass = horizontal ? 'w-full h-1.5' : 'h-full w-1.5'
  return (
    <button
      onClick={() => onBuild(dir)}
      className={clsx(
        'absolute flex items-center justify-center group bg-transparent cursor-pointer z-10',
        offset[dir],
        btnClass,
        'transition-all duration-200',
        'hover:scale-110',
      )}
      aria-label={t('game.wall.aria', {
        x,
        y,
        dir: dirLabel,
        defaultValue: `Build ${dirLabel} wall at (${x},${y})`,
      })}
      type="button"
    >
      <div
        className={clsx(
          'rounded bg-gray-500/70 transition-all duration-200 shadow',
          divClass,
          turn === 'R'
            ? 'group-hover:bg-rose-300/60 dark:group-hover:bg-rose-400/60'
            : 'group-hover:bg-indigo-300/60 dark:group-hover:bg-indigo-400/60',
        )}
      />
    </button>
  )
}
