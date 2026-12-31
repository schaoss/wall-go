import type { WallDir } from '@/lib/types'
import { useTranslation } from 'react-i18next'

export default function WallButton({
  tabIndex,
  dir,
  square,
  onBuild,
}: {
  tabIndex?: number
  dir: WallDir
  square: string
  onBuild: () => void
}) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      className={'wall-target ' + dir}
      aria-label={t('game.wall.aria', { square, dir: t('game.wall.' + dir) })}
      onClick={onBuild}
    />
  )
}
