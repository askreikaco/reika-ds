import { colStore, META, reqP, txDone } from './idb.js';
import type { BudgetOptions, UsageReport } from './types.js';

const MB = 1024 * 1024;
/** Eviction stops once usage is at or under this share of the limit. */
export const TARGET_RATIO = 0.9;
/** Fixed per-record cost on top of the ciphertext: IV, key and bookkeeping. */
export const RECORD_OVERHEAD = 96;
export const DEFAULT_ACCOUNT_MB = 100;
export const DEFAULT_MODULE_MB = 25;
/** META key holding running totals, updated in the same transaction as every record write. */
export const TOTALS_KEY = 'totals';
/** Name of the lastAccess index on every collection store. */
export const LA_INDEX = 'la';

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

export type Totals = UsageReport;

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

/** IndexedDB version derived from the user-facing schemaVersion, so lastAccess index migrations can ship. */
export const idbVersion = (schemaVersion: number): number => schemaVersion * 100 + 1;

export const emptyTotals = (): Totals => ({ bytes: 0, records: 0, byCollection: {} });

/** Applies a delta to running totals; drops a collection entry once it has no records. */
export function addTotals(t: Totals, coll: string, dBytes: number, dRecords: number): void {
  t.bytes += dBytes;
  t.records += dRecords;
  const c = (t.byCollection[coll] ??= { bytes: 0, records: 0 });
  c.bytes += dBytes;
  c.records += dRecords;
  if (c.records === 0) delete t.byCollection[coll];
}

/** Reads the totals inside a transaction that includes META. */
export async function readTotals(tx: IDBTransaction): Promise<Totals> {
  const v = (await reqP(tx.objectStore(META).get(TOTALS_KEY))) as Totals | undefined;
  return v ?? emptyTotals();
}

/**
 * Writes or deletes one record and adjusts the totals held in memory. Must run inside a
 * readwrite transaction that also includes META; the caller writes the totals back.
 * With newerOnly, a row is written only when it is newer than the stored one.
 */
export async function writeRecord(
  tx: IDBTransaction,
  totals: Totals,
  coll: string,
  id: string,
  row: BudgetRow | null,
  newerOnly = false,
): Promise<boolean> {
  const os = tx.objectStore(colStore(coll));
  const old = (await reqP(os.get(id))) as BudgetRow & { updatedAt: number } | undefined;
  if (row && newerOnly && old && old.updatedAt >= (row.updatedAt ?? 0)) return false;
  if (row) os.put(row, id);
  else if (old) os.delete(id);
  addTotals(
    totals,
    coll,
    (row ? rowBytes(row) : 0) - (old ? rowBytes(old) : 0),
    (row ? 1 : 0) - (old ? 1 : 0),
  );
  return true;
}

function eachRow(os: IDBObjectStore, fn: (cur: IDBCursorWithValue) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = os.openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return resolve();
      fn(cur);
      cur.continue();
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Full recount by cursor (never getAll). Also backfills lastAccess on rows written before the
 * index existed. Runs on open when totals are missing, and on explicit recount().
 */
export async function recountTotals(db: IDBDatabase, collections: string[]): Promise<Totals> {
  const tx = db.transaction([...collections.map(colStore), META], 'readwrite');
  const totals = emptyTotals();
  for (const c of collections) {
    await eachRow(tx.objectStore(colStore(c)), (cur) => {
      const row = cur.value as BudgetRow & { updatedAt: number };
      if (row.la === undefined) cur.update({ ...row, la: row.updatedAt });
      addTotals(totals, c, rowBytes(row), 1);
    });
  }
  tx.objectStore(META).put(totals, TOTALS_KEY);
  await txDone(tx);
  return totals;
}

export type Visit = 'take' | 'skip' | 'stop';

interface Lane {
  coll: string;
  req: IDBRequest<IDBCursorWithValue | null>;
  waiter: { resolve: (c: IDBCursorWithValue | null) => void; reject: (e: unknown) => void } | null;
}

/**
 * Visits records across collections in ascending lastAccess order by walking the `la` index
 * with one cursor per collection and merging the heads. Stops when visit returns 'stop'.
 * Never loads a full store.
 */
export async function walkLru(
  db: IDBDatabase,
  collections: string[],
  visit: (r: ScannedRow) => Visit,
): Promise<void> {
  if (collections.length === 0) return;
  const tx = db.transaction(collections.map(colStore), 'readonly');
  const waitFor = (lane: Lane) =>
    new Promise<IDBCursorWithValue | null>((resolve, reject) => {
      lane.waiter = { resolve, reject };
    });
  const lanes: Lane[] = collections.map((coll) => {
    const req = tx.objectStore(colStore(coll)).index(LA_INDEX).openCursor();
    const lane: Lane = { coll, req, waiter: null };
    req.onsuccess = () => {
      const w = lane.waiter;
      lane.waiter = null;
      w?.resolve(req.result);
    };
    req.onerror = () => {
      const w = lane.waiter;
      lane.waiter = null;
      w?.reject(req.error);
    };
    return lane;
  });
  const heads = await Promise.all(lanes.map((lane) => waitFor(lane)));
  const cursors = lanes.map((lane, i) => ({ lane, cur: heads[i] }));
  for (;;) {
    let best: (typeof cursors)[number] | null = null;
    let bestLa = Infinity;
    for (const c of cursors) {
      if (!c.cur) continue;
      const la = (c.cur.value as BudgetRow).la ?? 0;
      if (la < bestLa) {
        bestLa = la;
        best = c;
      }
    }
    if (!best?.cur) return;
    const row = best.cur.value as BudgetRow;
    const decision = visit({
      coll: best.lane.coll,
      id: String(best.cur.primaryKey),
      bytes: rowBytes(row),
      lastAccess: row.la ?? 0,
    });
    if (decision === 'stop') return;
    const next = waitFor(best.lane);
    best.cur.continue();
    best.cur = await next;
  }
}
