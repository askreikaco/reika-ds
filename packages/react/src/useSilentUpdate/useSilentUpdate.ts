import { useEffect, useRef } from 'react';

// Busy keys: a form or upload marks itself busy so a silent reload never lands in the middle of it.
const busyKeys = new Set<string>();

/** Marks work in progress (a form being typed in, an upload). No silent reload while any key is marked. */
export function markBusy(key: string): void {
  busyKeys.add(key);
}

/** Clears a busy key set by markBusy. */
export function clearBusy(key: string): void {
  busyKeys.delete(key);
}

export interface SilentUpdateOptions {
  /** Last check before a reload, e.g. the data outbox is empty. Return false to wait for the next safe moment. */
  canReload?: () => boolean | Promise<boolean>;
  /** Idle time with no pointer or key input that counts as a safe moment. Default 60 000 ms. */
  idleMs?: number;
  /** Time hidden before the page is visible again that counts as a safe moment. Default 300 000 ms (5 min). */
  hiddenMs?: number;
}

export interface SilentUpdate {
  /** Call on every route change. A pending update reloads there when the app is not busy. */
  notifyRouteChange: () => void;
}

const DEFAULT_IDLE_MS = 60_000;
const DEFAULT_HIDDEN_MS = 300_000;
const INPUT_EVENTS = ['pointerdown', 'keydown', 'touchstart'] as const;

// Silent service-worker update: a new worker that is waiting is activated (SKIP_WAITING) and the page reloads
// only at a safe moment: a route change, the tab visible again after 5 minutes hidden, or 60 s without input.
// Never while markBusy keys are set or canReload says no. Does nothing where service workers are unavailable.
export function useSilentUpdate(opts: SilentUpdateOptions = {}): SilentUpdate {
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const attemptRef = useRef<() => void>(() => {});
  const routeRef = useRef<SilentUpdate | null>(null);
  if (routeRef.current === null) {
    routeRef.current = { notifyRouteChange: () => attemptRef.current() };
  }

  useEffect(() => {
    const container = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
    if (!container) return;

    let waiting: ServiceWorker | null = null;
    let reloading = false;
    let hiddenAt: number | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    const cleanups: Array<() => void> = [];

    const idleMs = () => optsRef.current.idleMs ?? DEFAULT_IDLE_MS;
    const hiddenMs = () => optsRef.current.hiddenMs ?? DEFAULT_HIDDEN_MS;

    const attempt = async () => {
      if (!waiting || reloading || busyKeys.size > 0) return;
      const check = optsRef.current.canReload;
      if (check && !(await check())) return;
      // Re-check after the await: state may have changed while the app was asked.
      if (!waiting || reloading || busyKeys.size > 0) return;
      reloading = true;
      waiting.postMessage({ type: 'SKIP_WAITING' });
    };
    attemptRef.current = () => void attempt();

    const armIdle = () => {
      if (idleTimer !== undefined) clearTimeout(idleTimer);
      idleTimer = waiting ? setTimeout(() => void attempt(), idleMs()) : undefined;
    };

    // A worker that finished installing while a page is controlled is the waiting one.
    const onInstalled = (worker: ServiceWorker) => {
      waiting = worker;
      armIdle();
    };

    const watchInstalling = (installing: ServiceWorker, registration: ServiceWorkerRegistration) => {
      const onState = () => {
        if (installing.state === 'installed' && container.controller) onInstalled(registration.waiting ?? installing);
      };
      installing.addEventListener('statechange', onState);
      cleanups.push(() => installing.removeEventListener('statechange', onState));
    };

    const watch = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting && container.controller) onInstalled(registration.waiting);
      const onUpdateFound = () => {
        if (registration.installing) watchInstalling(registration.installing, registration);
      };
      registration.addEventListener('updatefound', onUpdateFound);
      cleanups.push(() => registration.removeEventListener('updatefound', onUpdateFound));
    };

    const onController = () => {
      if (reloading) window.location.reload();
    };
    container.addEventListener('controllerchange', onController);
    cleanups.push(() => container.removeEventListener('controllerchange', onController));

    const onInput = () => {
      if (waiting) armIdle();
    };
    for (const type of INPUT_EVENTS) {
      window.addEventListener(type, onInput, { passive: true });
      cleanups.push(() => window.removeEventListener(type, onInput));
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt >= hiddenMs()) void attempt();
      hiddenAt = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

    let active = true;
    void container.getRegistration?.().then((registration) => {
      if (active && registration) watch(registration);
    });

    return () => {
      active = false;
      if (idleTimer !== undefined) clearTimeout(idleTimer);
      for (const fn of cleanups) fn();
    };
  }, []);

  return routeRef.current;
}
