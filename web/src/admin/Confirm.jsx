import { useEffect, useRef } from 'react'

export default function Confirm({ title, children, action, onConfirm, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  return (
    <dialog className="admin-panel" ref={dialog} onCancel={onClose} aria-labelledby="confirm-title">
      <div className="stack">
        <h2 id="confirm-title">{title}</h2>
        <p>{children}</p>
        <button className="secondary" onClick={onClose}>Volver</button>
        <button className="dark" onClick={onConfirm}>{action}</button>
      </div>
    </dialog>
  )
}
