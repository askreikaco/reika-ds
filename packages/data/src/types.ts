/** A record the app stores. `id` is unique within its collection. */
export interface NewRecord {
  id: string;
  [field: string]: unknown;
}

/** A stored record. `updatedAt` (epoch ms) is stamped by local writes and drives LWW merges. */
export interface DataRecord extends NewRecord {
  updatedAt: number;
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
  /** Server state merged last-write-wins by updatedAt. Does not touch the outbox. */
  applyRemote(coll: string, records: DataRecord[]): Promise<ApplyResult>;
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
  /** Closes the connection without deleting anything. */
  close(): void;
}

export interface CreateStoreOptions {
  /** Lowercase app store name, e.g. "reika-social". */
  name: string;
  /** Hashed before use; never stored in clear. */
  userId: string;
  /** IndexedDB version. Bump when the collection list changes. */
  schemaVersion: number;
  collections: string[];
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
