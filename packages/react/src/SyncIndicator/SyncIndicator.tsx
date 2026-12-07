// Sync state as one line. The shape is the one @reika-ds/data createSync() reports (SyncState): status, lastSyncAt
// (epoch ms or null), queued and an optional error. Defined here so the React package does not depend on the data package;
// a SyncState from createSync() can be passed as it is.
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncState {
  status: SyncStatus | string;
  /** Last successful sync: Date, epoch ms or ISO string; null before the first one. */
  lastSyncAt: Date | number | string | null;
  /** Changes waiting to be sent. */
  queued: number;
  /** Message from the last failed cycle, if any. */
  error?: string | null;
}

export interface SyncLabels {
  synced: string; // {time}
  queued: string; // {count}
  offline: string;
  error: string;
  syncing: string;
  idle: string;
}

export const SYNC_LABELS: SyncLabels = {
  synced: 'Synced at {time}',
  queued: '{count} waiting to sync',
  offline: 'Offline',
  error: 'Sync failed',
  syncing: 'Syncing',
  idle: 'Not synced yet',
};

export type SyncKind = 'offline' | 'error' | 'syncing' | 'queued' | 'synced' | 'idle';

// Local time as HH:mm (24 hours): the default for {time}. Pass formatTime to use another zone or format.
export function clock24(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Priority: offline, error, syncing, queued (count), synced (time), idle. Offline keeps the queued count.
export function syncText(state: Partial<SyncState>, labels: Partial<SyncLabels> = {}, formatTime?: (d: Date) => string): { kind: SyncKind; text: string } {
  const L = { ...SYNC_LABELS, ...labels };
  const queued = Number(state.queued) || 0;
  const raw = state.lastSyncAt;
  const last = raw === null || raw === undefined || raw === '' ? null : new Date(raw);
  const valid = last !== null && !Number.isNaN(last.getTime());
  const fmt = formatTime ?? clock24;
  if (state.status === 'offline') {
    return { kind: 'offline', text: queued ? `${L.offline} · ${L.queued.replace('{count}', String(queued))}` : L.offline };
  }
  if (state.error) return { kind: 'error', text: L.error };
  if (state.status === 'syncing') return { kind: 'syncing', text: L.syncing };
  if (queued > 0) return { kind: 'queued', text: L.queued.replace('{count}', String(queued)) };
  if (valid) return { kind: 'synced', text: L.synced.replace('{time}', fmt(last as Date)) };
  return { kind: 'idle', text: L.idle };
}

export interface SyncIndicatorProps {
  state: SyncState;
  labels?: Partial<SyncLabels>;
  formatTime?: (d: Date) => string;
}

// One status line for the sync state (role status, polite).
export function SyncIndicator({ state, labels, formatTime }: SyncIndicatorProps) {
  const { kind, text } = syncText(state, labels, formatTime);
  return (
    <p className={`rds-sync rds-sync--${kind}`} role="status" aria-live="polite" data-kind={kind}>
      <span className="rds-sync__dot" aria-hidden="true" />
      <span className="rds-sync__text">{text}</span>
    </p>
  );
}
