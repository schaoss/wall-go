import { useLayoutEffect, useRef, type ReactNode } from 'react'

export default function Modal({
  title,
  onCancel,
  children,
}: {
  title: string
  onCancel: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    // Let the browser restore focus to the opener before React removes the dialog.
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={onCancel} className="game-dialog">
      {children}
    </dialog>
  )
}
