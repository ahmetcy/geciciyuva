import React, { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({ open, title, message, action, pending, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby={titleId} aria-describedby={messageId}
    onCancel={(event) => { event.preventDefault(); if (!pending) onCancel(); }}>
    <div className="confirm-surface">
      <h2 id={titleId}>{title}</h2>
      <p id={messageId}>{message}</p>
      <div className="confirm-actions">
        <button ref={cancelRef} className="button button-secondary" type="button" disabled={pending} onClick={onCancel}>Vazgeç</button>
        <button className="button button-danger" type="button" disabled={pending} onClick={onConfirm}>{action}</button>
      </div>
    </div>
  </dialog>;
}
