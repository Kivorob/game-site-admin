import { useEffect, useState } from 'react';

type ToastType = 'info' | 'success' | 'error';

type ToastItem = {
  id: string;
  message: string;
  type: ToastType;
};

type PendingItem = {
  id: string;
  label: string;
  progress: number;
};

type NotificationState = {
  toasts: ToastItem[];
  pending: PendingItem[];
};

const listeners = new Set<(state: NotificationState) => void>();
let state: NotificationState = { toasts: [], pending: [] };

const emit = () => {
  for (const l of listeners) l(state);
};

const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

export function notify(message: string, type: ToastType = 'info', ttlMs?: number): void {
  const resolved =
    ttlMs !== undefined ? ttlMs : type === 'success' || type === 'error' ? 5000 : 2000;
  const id = uid();
  state = { ...state, toasts: [{ id, message, type }, ...state.toasts].slice(0, 6) };
  emit();
  window.setTimeout(() => {
    state = { ...state, toasts: state.toasts.filter((t) => t.id !== id) };
    emit();
  }, resolved);
}

export function upsertPending(id: string, label: string, progress: number): void {
  const next = [...state.pending];
  const idx = next.findIndex((p) => p.id === id);
  const item = { id, label, progress: Math.max(0, Math.min(100, progress)) };
  if (idx >= 0) next[idx] = item;
  else next.push(item);
  state = { ...state, pending: next };
  emit();
}

export function clearPending(id: string): void {
  state = { ...state, pending: state.pending.filter((p) => p.id !== id) };
  emit();
}

export function NotificationViewport() {
  const [snap, setSnap] = useState<NotificationState>(state);

  useEffect(() => {
    listeners.add(setSnap);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);

  return (
    <>
      <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 400, width: 360, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {snap.toasts.map((t) => (
          <div
            key={t.id}
            className={`alert ${t.type === 'error' ? 'alert-error' : t.type === 'success' ? 'alert-success' : 'alert-info'}`}
            style={{ margin: 0, opacity: 1 }}
          >
            {t.message}
          </div>
        ))}
      </div>
      <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 390, width: 360, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {snap.pending.map((p) => (
          <div key={p.id} className="alert alert-info" style={{ margin: 0, opacity: 1 }}>
            {p.label}: {p.progress}%
          </div>
        ))}
      </div>
    </>
  );
}
