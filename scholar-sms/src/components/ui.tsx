import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { X } from 'lucide-react';

/* ---------- Toast ---------- */
type Toast = { id: number; msg: string; err?: boolean };
const ToastCtx = createContext<(msg: string, err?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, err = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, err }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.err ? 'err' : ''}`}>{t.msg}</div>
      ))}
    </ToastCtx.Provider>
  );
}

/* ---------- Badge ---------- */
const statusTone: Record<string, string> = {
  Active: 'green', Paid: 'green',
  Partial: 'amber', 'On leave': 'amber',
  Unpaid: 'rose',
};
export function StatusBadge({ value }: { value: string }) {
  const tone = statusTone[value] || 'gray';
  return (
    <span className={`badge ${tone}`}>
      <span className="dot" style={{ background: 'currentColor' }} />
      {value}
    </span>
  );
}

/* ---------- Modal ---------- */
export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="modal-title">{title}</span>
          <button className="btn-quiet" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Spinner ---------- */
export function Loading() {
  return <div className="center-screen"><div className="spinner" /></div>;
}

export function initials(name: string) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
