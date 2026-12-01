import { colStore, txDone } from './idb';
import type { BudgetOptions } from './types';

const MB = 1024 * 1024;
/** Eviction stops once usage is at or under this share of the limit. */
export const TARGET_RATIO = 0.9;
/** Fixed per-record cost on top of the ciphertext: IV, key and bookkeeping. */
export const RECORD_OVERHEAD = 96;
export const DEFAULT_ACCOUNT_MB = 100;
export const DEFAULT_MODULE_MB = 25;

/** Minimal row shape the budget code needs (the store's RecordRow also has iv and updatedAt). */
export interface BudgetRow {
  id: string;
  ct: ArrayBuffer;
  la?: number;
  updatedAt?: number;
}

export interface ScannedRow {
  coll: string;
  id: string;
  bytes: number;
  lastAccess: number;
}

const SEP = '\u0000';
export const pinKey = (coll: string, id: string): string => `${coll}${SEP}${id}`;

/** Approximate stored size of one record: ciphertext plus fixed overhead and the clear id. */
export const rowBytes = (row: BudgetRow): number => row.ct.byteLength + row.id.length * 2 + RECORD_OVERHEAD;

/** Store cap in bytes: accountMB alone, or the lower of accountMB and moduleMB when a module is named. */
export function resolveCapBytes(budget?: BudgetOptions): number {
  const account = (budget?.accountMB ?? DEFAULT_ACCOUNT_MB) * MB;
  if (!budget?.module) return account;
  return Math.min(account, (budget.moduleMB ?? DEFAULT_MODULE_MB) * MB);
}

/** Reads every record row of the given collections with its approximate size and last access. */
export async function scanRows(db: IDBDatabase, collections: string[]): Promise<ScannedRow[]> {
  const out: ScannedRow[] = [];
  for (const c of collections) {
    const os = db.transaction(colStore(c), 'readonly').objectStore(colStore(c));
    const keysReq = os.getAllKeys();
    const rowsReq = os.getAll();
    await txDone(os.transaction);
    const keys = keysReq.result;
    const rows = rowsReq.result as BudgetRow[];
    keys.forEach((k, i) => {
      const row = rows[i];
      out.push({ coll: c, id: String(k), bytes: rowBytes(row), lastAccess: row.la ?? row.updatedAt ?? 0 });
    });
  }
  return out;
}

export interface EvictionPlan {
  victims: ScannedRow[];
  freed: number;
}

/**
 * Least-recently-used first, skipping protected records (pinned or referenced by the outbox).
 * Picks victims until `needFree` bytes are covered or candidates run out.
 */
export function planEviction(rows: ScannedRow[], protectedKeys: Set<string>, needFree: number): EvictionPlan {
  const candidates = rows
    .filter((r) => !protectedKeys.has(pinKey(r.coll, r.id)))
    .sort((a, b) => a.lastAccess - b.lastAccess || a.coll.localeCompare(b.coll) || a.id.localeCompare(b.id));
  const victims: ScannedRow[] = [];
  let freed = 0;
  for (const c of candidates) {
    if (freed >= needFree) break;
    victims.push(c);
    freed += c.bytes;
  }
  return { victims, freed };
}
