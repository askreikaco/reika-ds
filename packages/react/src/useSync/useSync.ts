import { useCallback, useSyncExternalStore } from 'react';

export type SyncStatusValue = 'idle' | 'syncing' | 'offline' | 'error';

/** Snapshot shape of a sync engine from `@reika-ds/data` (`createSync`). Structural, so this package needs no dependency on it. */
export interface SyncSnapshot {
  status: SyncStatusValue;
  lastSyncAt: number | null;
  queued: number;
  error?: string;
}

/** The part of a sync engine this hook reads. Any object from `createSync` fits. */
export interface SyncSource {
  readonly state: SyncSnapshot;
  subscribe(fn: (state: SyncSnapshot) => void): () => void;
}

/** Returns the engine's current state and re-renders on every change. Call `sync.syncNow()` from the app. */
export function useSync(sync: SyncSource): SyncSnapshot {
  const subscribe = useCallback((onChange: () => void) => sync.subscribe(() => onChange()), [sync]);
  const getSnapshot = useCallback(() => sync.state, [sync]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
