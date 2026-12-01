import type {
  OutboxOp,
  Store,
  SyncEngine,
  SyncOptions,
  SyncPullBatch,
  SyncPullResult,
  SyncState,
  SyncStatus,
} from './types.js';

const DEFAULT_INTERVAL_MS = 60_000;
const BACKOFF_BASE_MS = 1_000;
const BACKOFF_CAP_MS = 5 * 60_000;

/** Failure n waits between half and all of min(cap, base * 2^(n-1)): exponential, jittered, capped. */
function backoffMs(failures: number, random: () => number = Math.random): number {
  const exp = Math.min(BACKOFF_CAP_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, failures - 1));
  return Math.min(BACKOFF_CAP_MS, Math.round(exp / 2 + (random() * exp) / 2));
}

const isOffline = (): boolean => globalThis.navigator?.onLine === false;

/**
 * Batches and the cursor to store after a pull. A bare array has no server cursor, so the cursor is
 * the largest updatedAt received, as a string; with no records the previous cursor is kept.
 */
function normalizePull(
  res: SyncPullBatch[] | SyncPullResult,
  previous: string | null,
): { batches: SyncPullBatch[]; cursor: string | null } {
  if (Array.isArray(res)) {
    let max: number | null = null;
    for (const b of res) {
      for (const r of b.records) if (max === null || r.updatedAt > max) max = r.updatedAt;
    }
    return { batches: res, cursor: max === null ? previous : String(max) };
  }
  return { batches: res.batches ?? [], cursor: res.cursor === undefined ? previous : res.cursor };
}

/**
 * Sync loop over a Store: flush the outbox with `push`, acknowledge what the server confirms, then
 * `pull` and merge last-write-wins. One cycle runs at a time. Failures back off with jitter (max
 * 5 min). Offline cycles do nothing until the browser reports 'online'.
 */
export function createSync(store: Store, options: SyncOptions): SyncEngine {
  const { push, pull } = options;
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  if (typeof push !== 'function' || typeof pull !== 'function') throw new Error('push and pull are required');
  if (!(intervalMs > 0) || !Number.isFinite(intervalMs)) throw new Error('intervalMs must be a positive number');

  const subscribers = new Set<(state: SyncState) => void>();
  let state: SyncState = { status: isOffline() ? 'offline' : 'idle', lastSyncAt: null, queued: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inflight: Promise<void> | null = null;
  let rerun = false;
  let failures = 0;
  let stopped = false;

  const commit = (next: SyncState): void => {
    state = next;
    try {
      options.onState?.(state);
    } catch {
      // A throwing app callback must not stop the sync loop.
    }
    for (const fn of [...subscribers]) {
      try {
        fn(state);
      } catch {
        // Same for subscribers.
      }
    }
  };

  const setStatus = (status: SyncStatus, extra: Partial<SyncState> = {}): void => {
    const { error: _previous, ...rest } = state;
    commit({ ...rest, status, ...extra });
  };

  const clearTimer = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  const schedule = (ms: number): void => {
    clearTimer();
    if (stopped) return;
    timer = setTimeout(() => {
      timer = undefined;
      void run();
    }, ms);
  };

  const queuedCount = async (fallback: number): Promise<number> => {
    try {
      return (await store.outbox()).length;
    } catch {
      return fallback;
    }
  };

  /** One full cycle. Returns true on success; on failure or offline it schedules the next attempt. */
  async function cycle(): Promise<boolean> {
    if (isOffline()) {
      setStatus('offline', { queued: await queuedCount(state.queued) });
      schedule(intervalMs);
      return false;
    }
    setStatus('syncing');
    const startedAt = Date.now();
    try {
      const ops: OutboxOp[] = await store.outbox();
      if (ops.length > 0) {
        const res = await push(ops);
        const accepted = new Set(res.ackIds ?? []);
        const confirmed = ops.filter((o) => accepted.has(o.id)).map((o) => o.id);
        if (confirmed.length > 0) await store.ackOutbox(confirmed);
        for (const batch of res.records ?? []) await store.applyRemote(batch.coll, batch.records);
      }
      const cursor = await store.pullCursor();
      const next = normalizePull(await pull(cursor), cursor);
      for (const batch of next.batches) await store.applyRemote(batch.coll, batch.records);
      if (next.cursor !== cursor) await store.setPullCursor(next.cursor);
      await store.markSynced(startedAt);
      failures = 0;
      const queued = await queuedCount(0);
      setStatus(isOffline() ? 'offline' : 'idle', { lastSyncAt: startedAt, queued });
      schedule(intervalMs);
      return true;
    } catch (err) {
      failures += 1;
      const message = err instanceof Error ? err.message : String(err);
      const queued = await queuedCount(state.queued);
      if (isOffline()) {
        setStatus('offline', { queued });
        schedule(intervalMs);
      } else {
        setStatus('error', { error: message, queued });
        schedule(backoffMs(failures));
      }
      return false;
    }
  }

  /** Single-flight: a call during a cycle marks one more cycle to run after it and shares its promise. */
  function run(): Promise<void> {
    if (stopped) return Promise.resolve();
    if (inflight) {
      rerun = true;
      return inflight;
    }
    clearTimer();
    inflight = (async () => {
      try {
        do {
          rerun = false;
          if (!(await cycle())) break;
        } while (rerun && !stopped);
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  const onOnline = (): void => {
    if (stopped) return;
    failures = 0;
    void run();
  };
  const onOffline = (): void => {
    if (stopped) return;
    clearTimer();
    setStatus('offline');
  };
  const listening = typeof globalThis.addEventListener === 'function';
  if (listening) {
    globalThis.addEventListener('online', onOnline);
    globalThis.addEventListener('offline', onOffline);
  }

  void run();

  return {
    get state() {
      return state;
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
    syncNow: () => run(),
    stop() {
      if (stopped) return;
      stopped = true;
      clearTimer();
      if (listening) {
        globalThis.removeEventListener('online', onOnline);
        globalThis.removeEventListener('offline', onOffline);
      }
      subscribers.clear();
    },
  };
}
