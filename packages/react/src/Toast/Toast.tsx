import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

// Toast queue: useToast().show(...) returns a handle. At most MAX_VISIBLE toasts show; the rest wait in order.
// Each toast times out (default 6 s; 0 = stays until dismissed). Hover or focus inside a toast pauses its timer.
// The region is an aria-live polite region that is always rendered, so the first message is announced.
export type ToastKind = 'info' | 'success' | 'warning' | 'error';

export interface ToastOptions {
  title: string;
  text?: string;
  kind?: ToastKind;
  /** Action such as Undo. Runs, then the toast closes. */
  action?: { label: string; onClick: () => void };
  /** Milliseconds before the toast closes on its own. 0 keeps it until dismissed. Default 6000. */
  timeout?: number;
}

export interface ToastHandle {
  id: string;
  dismiss: () => void;
}

export interface ToastLabels {
  close?: string;
  region?: string;
}

const DEFAULT_LABELS: Required<ToastLabels> = { close: 'Close', region: 'Notifications' };
const DEFAULT_TIMEOUT = 6000;
export const MAX_VISIBLE = 3;

interface Entry {
  id: string;
  opts: ToastOptions;
}

interface ToastApi {
  show: (opts: ToastOptions) => ToastHandle;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children, labels }: { children?: ReactNode; labels?: ToastLabels }) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const [queue, setQueue] = useState<Entry[]>([]);
  const [visible, setVisible] = useState<Entry[]>([]);
  const seq = useRef(0);

  // Promote waiting toasts while there is room. Order is preserved.
  useEffect(() => {
    if (visible.length >= MAX_VISIBLE || queue.length === 0) return;
    const room = MAX_VISIBLE - visible.length;
    const next = queue.slice(0, room);
    setVisible((v) => [...v, ...next]);
    setQueue((q) => q.slice(room));
  }, [queue, visible]);

  const dismiss = useCallback((id: string) => {
    setVisible((v) => v.filter((e) => e.id !== id));
    setQueue((q) => q.filter((e) => e.id !== id));
  }, []);

  const show = useCallback(
    (opts: ToastOptions): ToastHandle => {
      seq.current += 1;
      const id = `rds-toast-${seq.current}`;
      setQueue((q) => [...q, { id, opts }]);
      return { id, dismiss: () => dismiss(id) };
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="rds-toast-region" role="region" aria-label={L.region} aria-live="polite">
        {visible.map((e) => (
          <ToastItem key={e.id} entry={e} closeLabel={L.close} onClose={() => dismiss(e.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ entry, closeLabel, onClose }: { entry: Entry; closeLabel: string; onClose: () => void }) {
  const { opts } = entry;
  const total = opts.timeout ?? DEFAULT_TIMEOUT;
  const remaining = useRef(total);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const arm = () => {
    clear();
    if (total <= 0 || pausedRef.current) return;
    started.current = Date.now();
    timer.current = setTimeout(onClose, remaining.current);
  };

  useEffect(() => {
    arm();
    return clear;
    // Arm once per toast; onClose is stable enough for the lifetime of the entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id]);

  const pause = () => {
    if (pausedRef.current) return;
    pausedRef.current = true;
    setPaused(true);
    if (total > 0) remaining.current = Math.max(0, remaining.current - (Date.now() - started.current));
    clear();
  };
  const resume = () => {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    arm();
  };

  const kind = opts.kind ?? 'info';
  const role = kind === 'warning' || kind === 'error' ? 'alert' : 'status';
  return (
    <div
      className={`rds-toast rds-toast--${kind}${paused ? ' rds-toast--paused' : ''}`}
      role={role}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) resume();
      }}
    >
      <div className="rds-toast__body">
        <p className="rds-toast__title">{opts.title}</p>
        {opts.text ? <p className="rds-toast__text">{opts.text}</p> : null}
      </div>
      {opts.action ? (
        <button
          type="button"
          className="rds-toast__action"
          onClick={() => {
            opts.action?.onClick();
            onClose();
          }}
        >
          {opts.action.label}
        </button>
      ) : null}
      <button type="button" className="rds-toast__close" aria-label={closeLabel} title={closeLabel} onClick={onClose}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** useToast(): show(options) queues a toast and returns { id, dismiss }. Needs a ToastProvider above it. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('rds: useToast needs a <ToastProvider> above it');
  return api;
}
