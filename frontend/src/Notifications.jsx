import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';
import ConfirmDialog from './ConfirmDialog';

const timestamp = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

export default function Notifications({ revision }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let pending = false;

    async function load() {
      if (pending || signal.aborted) return;
      pending = true;
      try {
        const notifications = await api.notifications(signal);
        if (signal.aborted) return;
        setItems(notifications);
        setError('');
        const unread = notifications.filter((item) => item.read_at_ms === null);
        if (open && unread.length) {
          const ids = unread.map((item) => item.id);
          for (let index = 0; index < ids.length && !signal.aborted; index += 500) {
            await api.readNotifications(ids.slice(index, index + 500), signal);
          }
          if (!signal.aborted) {
            const marked = new Set(ids);
            setItems((current) => current.map((item) =>
              marked.has(item.id) ? { ...item, read_at_ms: Date.now() } : item,
            ));
          }
        }
      } catch (problem) {
        if (!signal.aborted) setError(problem.message);
      } finally {
        pending = false;
      }
    }

    load();
    window.addEventListener('focus', load);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 20000);
    return () => {
      controller.abort();
      window.removeEventListener('focus', load);
      window.clearInterval(timer);
    };
  }, [open, refresh, revision]);

  async function confirmDelete() {
    if (!deleteTarget || deleting !== null) return;
    const id = deleteTarget.id;
    setDeleting(id);
    setError('');
    try {
      await api.deleteNotification(id);
      setItems((current) => current.filter((item) => item.id !== id));
      setRefresh((value) => value + 1);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setDeleting(null);
      setDeleteTarget(null);
    }
  }

  const unreadCount = open ? 0 : (items ?? []).filter((item) => item.read_at_ms === null).length;

  return <>
    <button className="icon-button notification-trigger" type="button"
      aria-label={unreadCount ? `Bildirimler, ${unreadCount} okunmamış` : 'Bildirimler'}
      aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { dialog.current.showModal(); setOpen(true); }}>
      <span className="bell-icon" aria-hidden="true" />
      {unreadCount > 0 && <span className="notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    <dialog ref={dialog} className="notification-dialog" aria-labelledby="notification-title"
      onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
      <div className="notification-surface">
        <div className="notification-header">
          <h2 id="notification-title">Bildirimler</h2>
          <button className="notification-close" type="button" aria-label="Bildirimleri kapat" onClick={() => dialog.current.close()}>×</button>
        </div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        {items === null && !error && <p className="notification-empty" role="status">Bildirimler yükleniyor…</p>}
        {items?.length === 0 && <p className="notification-empty">Henüz bildiriminiz yok.</p>}
        {items?.length > 0 && <ul className="notification-list">{items.map((item) => <li key={item.id}>
          <div><h3>{item.title}</h3><p>{item.message}</p><time dateTime={new Date(item.created_at_ms).toISOString()}>{timestamp.format(item.created_at_ms)}</time></div>
          <button className="notification-delete" type="button" disabled={deleting !== null}
            aria-label={`${item.title} bildirimini sil`} onClick={() => setDeleteTarget(item)}>Sil</button>
        </li>)}</ul>}
      </div>
    </dialog>
    <ConfirmDialog open={Boolean(deleteTarget)} title="Bildirim silinsin mi?"
      message={deleteTarget ? `“${deleteTarget.title}” bildirimi silinecek.` : ''}
      action="Bildirimi sil" pending={deleting !== null}
      onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
  </>;
}
