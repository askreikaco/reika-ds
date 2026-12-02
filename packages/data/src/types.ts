/** A record the app stores. `id` is unique within its collection. */
export interface NewRecord {
  id: string;
  [field: string]: unknown;
}

/** A stored record. `updatedAt` (epoch ms) is stamped by local writes and drives LWW merges. */
export interface DataRecord extends NewRecord {
  updatedAt: number;
}

/**
 * A record from the server. `deleted: true` is a remote delete: it removes the local row when its
 * `updatedAt` is >= the local row's. A deleted marker is never stored.
 */
export interface RemoteRecord extends DataRecord {
  deleted?: true;
}

/** One queued local write, in the order it was made. `id` is the outbox op id, not the record id. */
export interface OutboxOp {
  id: string;
  coll: string;
  op: 'put' | 'delete';
  /** For 'delete' this is a tombstone: `{ id, updatedAt }`. */
  record: DataRecord;
  ts: number;
}

export type ExpiryResult =
  | { expired: false }
  | { expired: true; wiped: true }
  | { expired: true; blocked: true; unsent: number };

export type SignOutResult =
  | { blocked: true; unsent: number; wiped?: false }
  | { wiped: true; discarded: number; blocked?: false };

export interface ApplyResult {
  applied: number;
  skipped: number;
  /** Present only when the store is still over budget after eviction. Unsent local writes are never dropped. */
  overBudget?: true;
  unsent?: number;
  /**
   * How many of the records above (already counted in `skipped`) were skipped because the id has an
   * unsent local op. Pending ops win locally: the local change must not vanish before push, and the
   * push response carries the server's state.
   */
  pending: number;
}

export interface BudgetOptions {
  /** Whole-account cap for this store, MB. Default 100. */
  accountMB?: number;
  /** Module cap, MB. Default 25. Applies only when `module` is set (cap = lower of the two). */
  moduleMB?: number;
  /** Module name, e.g. "social". Used in reports; enables moduleMB. */
  module?: string;
  /** Called when a local write or remote merge leaves the store over budget. Writes still succeed. */
  onOverBudget?: (event: OverBudgetEvent) => void;
}

export interface OverBudgetEvent {
  overBudget: true;
  /** Outbox ops that are not yet acknowledged; their records are never evicted. */
  unsent: number;
  bytes: number;
  capBytes: number;
  /** Set when budget enforcement itself failed; the write is still committed. */
  error?: string;
}

export interface UsageReport {
  bytes: number;
  records: number;
  byCollection: Record<string, { bytes: number; records: number }>;
}

export interface Store {
  get(coll: string, id: string): Promise<DataRecord | undefined>;
  list(coll: string): Promise<DataRecord[]>;
  /** Writes locally, stamps updatedAt = now, and appends a 'put' op to the outbox. */
  put(coll: string, record: NewRecord): Promise<DataRecord>;
  /** Removes locally and appends a 'delete' op (tombstone) to the outbox. */
  delete(coll: string, id: string): Promise<void>;
  /** Pending local ops, oldest first. */
  outbox(): Promise<OutboxOp[]>;
  /** Removes acknowledged ops by outbox op id. Returns how many were removed. */
  ackOutbox(ids: string[]): Promise<number>;
  /**
   * Server state merged last-write-wins by updatedAt. Does not touch the outbox. Records whose id has
   * an unsent op are skipped (see ApplyResult.pending). `deleted: true` removes the row when newer or equal.
   */
  applyRemote(coll: string, records: RemoteRecord[]): Promise<ApplyResult>;
  /** Removes the local row for an id without writing an outbox op. For restoring server state after a rejected push. */
  discardLocal(coll: string, id: string): Promise<void>;
  /** Epoch ms of the last successful sync, or null if never marked. */
  lastSyncAt(): Promise<number | null>;
  markSynced(at?: number): Promise<void>;
  /** Wipes when offline longer than maxOfflineDays and nothing is unsent; otherwise reports blocked. */
  checkExpiry(opts?: { maxOfflineDays?: number }): Promise<ExpiryResult>;
  /** Deletes the database (records, outbox, key). The store is unusable afterwards. Apps should call signOut(). */
  wipe(): Promise<void>;
  /** Sign-out guard: blocks while the outbox has unsent ops unless force is set; otherwise wipes. */
  signOut(opts?: { force?: boolean }): Promise<SignOutResult>;
  /** Call on server revoke: wipes immediately and reports how many unsent ops were discarded. */
  onRevoked(): Promise<{ discarded: number }>;
  /** All collections plus the outbox, encrypted with a key derived from the passphrase. */
  exportEncrypted(passphrase: string): Promise<Uint8Array>;
  /** Approximate bytes and record counts, total and per collection. */
  usage(): Promise<UsageReport>;
  /** Full recount from the stored rows (repair and checks; totals are otherwise kept current). */
  recount(): Promise<UsageReport>;
  /** Pinned records are never evicted. Pinning does not need the record to exist yet. */
  pin(coll: string, id: string): Promise<void>;
  unpin(coll: string, id: string): Promise<void>;
  /** Sync pull cursor, or null before the first pull. Used by createSync; stored with the store's meta. */
  pullCursor(): Promise<string | null>;
  setPullCursor(cursor: string | null): Promise<void>;
  /** Closes the connection without deleting anything. */
  close(): void;
}

export interface CreateStoreOptions {
  /** Lowercase app store name, e.g. "reika-social". */
  name: string;
  /** Hashed before use; never stored in clear. */
  userId: string;
  /**
   * Optional tenant scope (e.g. an org id). When set, the database is separate per (userId, scope).
   * Unset keeps the original database name. Non-empty, at most 128 characters.
   */
  scope?: string;
  /** IndexedDB version. Bump when the collection list changes. */
  schemaVersion: number;
  collections: string[];
  /** Local size budget. Defaults: accountMB 100, moduleMB 25. */
  budget?: BudgetOptions;
}

export interface ExportPayload {
  format: 'reika-data-export';
  v: 1;
  store: string;
  schemaVersion: number;
  exportedAt: number;
  collections: Record<string, DataRecord[]>;
  outbox: OutboxOp[];
}

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

/** Snapshot of the sync engine. A new object is created on every change. */
export interface SyncState {
  status: SyncStatus;
  /** Epoch ms at the start of the last successful cycle, or null if none has completed. */
  lastSyncAt: number | null;
  /** Outbox ops not yet acknowledged, as of the last cycle or syncNow(). */
  queued: number;
  /** Message from the last failed cycle. Cleared on the next successful one. */
  error?: string;
}

export interface SyncPullBatch {
  coll: string;
  records: RemoteRecord[];
}

/** A push the server refused for one op. `id` is the outbox op id. */
export interface SyncRejected {
  id: string;
  reason?: string;
  /**
   * Server state for the record, restored locally after the op is removed from the outbox. A tombstone
   * `{ id, updatedAt, deleted: true }` (for example after a server-side delete) removes the local row.
   */
  record?: RemoteRecord;
}

export interface SyncPushResult {
  /** Outbox op ids the server accepted. Ops not listed stay queued and are sent again. */
  ackIds?: string[];
  /** Outbox op ids the server refused. They are removed from the outbox and not retried. */
  rejected?: SyncRejected[];
  /** Optional server state to merge after the push, applied last-write-wins. */
  records?: SyncPullBatch[];
}

/** Argument of SyncOptions.onReject. */
export interface SyncRejectEvent {
  op: OutboxOp;
  reason?: string;
}

/** Pull result with the server's cursor for the next pull. */
export interface SyncPullResult {
  batches: SyncPullBatch[];
  /** Opaque, server-issued. Persisted by the engine and passed to the next pull. null means no cursor. */
  cursor: string | null;
  /** True when more changes are waiting after `cursor`. The engine pulls again, up to maxPullPages per cycle. */
  hasMore?: boolean;
}

export interface SyncOptions {
  /** Sends queued ops. Only ids in `ackIds` are removed from the outbox. */
  push: (ops: OutboxOp[]) => Promise<SyncPushResult>;
  /**
   * Returns server changes after `cursor`. `null` on the first pull (and after a wipe).
   * Return `{ batches, cursor }` so the server sets the cursor. A bare array of batches is also
   * accepted: the engine then uses the largest `updatedAt` it received, as a string, as the cursor.
   */
  pull: (cursor: string | null) => Promise<SyncPullBatch[] | SyncPullResult>;
  /** Interval between healthy cycles. Default 60 000 ms. */
  intervalMs?: number;
  /** Max pull pages per cycle while `hasMore` is true. Default 20. */
  maxPullPages?: number;
  /** Called for each op the server rejected, after it is removed from the outbox. Exceptions are ignored. */
  /**
   * Called for each rejected op, before any restore. For a rejected op without `record`, return 'discard' to remove
   * its local row (for example a create the server refused). 'keep', nothing, or a throw keeps the row (the default).
   * When `record` is given the restore happens whatever is returned. The newer-local-intent guard overrides both:
   * with an unsent or later op for the same record, neither a restore nor a discard happens.
   */
  onReject?: (event: SyncRejectEvent) => 'discard' | 'keep' | void;
  /** Called with each new state snapshot. Exceptions are ignored. */
  onState?: (state: SyncState) => void;
}

export interface SyncEngine {
  /** Current snapshot. Identity changes only when the state changes. */
  readonly state: SyncState;
  /** Calls `fn` with each new snapshot. Returns an unsubscribe function. */
  subscribe(fn: (state: SyncState) => void): () => void;
  /** Runs a cycle now. If one is running, a second cycle runs after it. Resolves when the cycle(s) end. */
  syncNow(): Promise<void>;
  /** Stops timers and online/offline listeners. Subscriptions are dropped. */
  stop(): void;
}
