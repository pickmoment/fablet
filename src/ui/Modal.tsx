import { useRef, useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Close before removal so the browser can restore the previous editing focus.
  useLayoutEffect(() => {
    const modal = ref.current!
    const editor = document.activeElement
    const selection =
      editor instanceof HTMLTextAreaElement
        ? ([editor.selectionStart, editor.selectionEnd, editor.selectionDirection] as const)
        : undefined
    modal.showModal()
    modal.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => {
      modal.close()
      // Chromium can restore activeElement without restoring the editable caret.
      if (editor instanceof HTMLTextAreaElement && selection)
        queueMicrotask(() => {
          if (editor.isConnected && document.activeElement === editor) editor.setSelectionRange(...selection)
        })
    }
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      aria-label={title}
      className="modal"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="dialog-body">
        <header>
          <h2>{title}</h2>
          <button className="icon-btn" title="닫기" onClick={onClose}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
