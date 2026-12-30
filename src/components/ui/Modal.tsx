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
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onCancel}
      className="m-auto max-h-[94dvh] rounded-2xl shadow-2xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 backdrop:bg-black/45"
    >
      {children}
    </dialog>
  )
}
