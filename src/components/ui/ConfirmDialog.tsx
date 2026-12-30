import Modal from './Modal'
import GameButton from './GameButton'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  clock?: string
  notice?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  clock,
  notice,
  confirmText = '確定',
  cancelText = '取消',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null
  return (
    <Modal title={title} onCancel={onCancel}>
      <section className="confirm-dialog flex flex-col gap-4 p-6">
        <h2 className="text-lg font-extrabold text-center">{title}</h2>
        <p className="whitespace-pre-line text-center">{message}</p>
        {clock && (
          <p className="timer" role="timer">
            {clock}
          </p>
        )}
        {notice && (
          <p role="status" className="timeout-note">
            {notice}
          </p>
        )}
        <div className="flex gap-4 flex-wrap justify-end">
          <GameButton className="min-h-11" onClick={onCancel}>
            {cancelText}
          </GameButton>
          <GameButton className="min-h-11" onClick={onConfirm} variant="danger">
            {confirmText}
          </GameButton>
        </div>
      </section>
    </Modal>
  )
}
