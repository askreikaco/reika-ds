import {
  idbVersion,
  pinKey,
  readTotals,
  recountTotals,
  resolveCapBytes,
  TARGET_RATIO,
  TOTALS_KEY,
  walkLru,
  writeRecord,
  type ScannedRow,
  type Totals,
} from './budget.js';
import { encryptExport, generateKey, open, seal, sha256Hex } from './crypto.js';
import { deviceState } from './device.js';
import { META, OUTBOX, colStore, deleteDb, openDb, reqP, txDone } from './idb.js';
import { trackDatabase, untrackDatabase } from './wipe.js';
import type {
  ApplyResult,
  CreateStoreOptions,
  DataRecord,
  ExpiryResult,
  ExportPayload,
  NewRecord,
  OutboxOp,
  OverBudgetEvent,
  RemoteRecord,
  SignOutResult,
  Store,
  UsageReport,
} from './types.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESERVED = new Set([OUTBOX, META]);

/** What is stored per record: id and updatedAt in clear, everything else sealed. */
interface RecordRow {
  id: string;
  updatedAt: number;
  /** Last access (write or get), epoch ms. Drives LRU eviction. */
  la?: number;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

const PINS = 'pins';
/** META key for the sync pull cursor (server-issued string). */
const PULL_CURSOR = 'pullCursor';

interface BudgetReport {
  overBudget: boolean;
  unsent: number;
  bytes: number;
  capBytes: number;
  error?: string;
}

/** What is stored per outbox op: id and ts in clear, the op itself sealed. */
interface OutboxRow {
  id: string;
  ts: number;
  iv: Uint8Array;
  ct: ArrayBuffer;
}

interface OutboxPayload {
  coll: string;
  op: 'put' | 'delete';
  record: DataRecord;
}

const recordAad = (coll: string, id: string): string => `col\u0000${coll}\u0000${id}`;
/** Key of an unsent op's target record, for the pending-ops-win check in applyRemote. */
const pendingKey = (coll: string, id: string): string => `${coll}\u0000${id}`;
const outboxAad = (opId: string): string => `outbox\u0000${opId}`;

function validateOptions(o: CreateStoreOptions): void {
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(o.name)) throw new Error('name must be lowercase letters, digits, dashes');
  if (!o.userId) throw new Error('userId is required');
  if (!Number.isInteger(o.schemaVersion) || o.schemaVersion < 1) {
    throw new Error('schemaVersion must be an integer >= 1');
  }
  if (!Array.isArray(o.collections) || o.collections.length === 0) {
    throw new Error('collections must be a non-empty array');
  }
  for (const c of o.collections) {
    if (!c || RESERVED.has(c)) throw new Error(`invalid collection name "${c}"`);
  }
  if (new Set(o.collections).size !== o.collections.length) throw new Error('duplicate collection names');
  if (o.scope !== undefined && (typeof o.scope !== 'string' || o.scope === '' || o.scope.length > 128)) {
    throw new Error('scope must be a non-empty string of at most 128 characters');
  }
  const b = o.budget;
  if (b) {
    for (const [k, v] of [['accountMB', b.accountMB], ['moduleMB', b.moduleMB]] as const) {
      if (v !== undefined && !(Number.isFinite(v) && v > 0)) throw new Error(`budget.${k} must be a positive number`);
    }
    if (b.module !== undefined && (typeof b.module !== 'string' || b.module === '')) {
      throw new Error('budget.module must be a non-empty string');
    }
  }
}

async function loadOrCreateKey(db: IDBDatabase): Promise<CryptoKey> {
  const existing = await reqP(db.transaction(META, 'readonly').objectStore(META).get('key'));
  if (existing) return existing as CryptoKey;

  const key = await generateKey();
  const tx = db.transaction(META, 'readwrite');
  const meta = tx.objectStore(META);
  let won = true;
  // A second tab may race us; the loser's ConstraintError is swallowed, not allowed to abort.
  const keyReq = meta.add(key, 'key');
  keyReq.onerror = (ev) => {
    ev.preventDefault();
    won = false;
  };
  const createdReq = meta.add(Date.now(), 'createdAt');
  createdReq.onerror = (ev) => ev.preventDefault();
  await txDone(tx);
  if (won) return key;
  return (await reqP(db.transaction(META, 'readonly').objectStore(META).get('key'))) as CryptoKey;
}

export async function createStore(options: CreateStoreOptions): Promise<Store> {
  validateOptions(options);
  // Without scope the name is unchanged from earlier versions (no migration).
  const account =
    options.scope === undefined
      ? await sha256Hex(options.userId)
      : await sha256Hex(`${options.userId}\u0000${options.scope}`);
  const dbName = `reika-data:${options.name}:${account}`;
  const db = await openDb(dbName, idbVersion(options.schemaVersion), options.collections);
  trackDatabase(dbName);
  for (const c of options.collections) {
    if (!db.objectStoreNames.contains(colStore(c))) {
      db.close();
      throw new Error(`collection "${c}" is missing from the database; bump schemaVersion`);
    }
  }
  db.onversionchange = () => db.close();
  const key = await loadOrCreateKey(db);
  // Running totals are missing on first open and after a schema migration: recount once.
  if ((await reqP(db.transaction(META, 'readonly').objectStore(META).get(TOTALS_KEY))) === undefined) {
    await recountTotals(db, options.collections);
  }
  return new StoreImpl(options, dbName, db, key);
}

class StoreImpl implements Store {
  private closed = false;
  private chain: Promise<unknown> = Promise.resolve();
  private readonly collections: Set<string>;

  constructor(
    private readonly options: CreateStoreOptions,
    private readonly dbName: string,
    private readonly db: IDBDatabase,
    private readonly key: CryptoKey,
  ) {
    this.collections = new Set(options.collections);
  }

  /** Serializes read-then-write operations within this store instance. */
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(fn, fn);
    this.chain = run.catch(() => undefined);
    return run;
  }

  private live(): IDBDatabase {
    if (this.closed) throw new Error('store is closed (wiped, revoked or closed); create a new store');
    return this.db;
  }

  private coll(coll: string): string {
    if (!this.collections.has(coll)) throw new Error(`unknown collection "${coll}"`);
    return colStore(coll);
  }

  async get(coll: string, id: string): Promise<DataRecord | undefined> {
    const db = this.live();
    const store = this.coll(coll);
    // Reads also touch lastAccess so LRU eviction keeps recently used records.
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    const row = await new Promise<RecordRow | undefined>((resolve, reject) => {
      const req = os.get(id);
      req.onsuccess = () => {
        const found = req.result as RecordRow | undefined;
        if (found) os.put({ ...found, la: Date.now() }, id);
        resolve(found);
      };
      req.onerror = () => reject(req.error);
    });
    await txDone(tx);
    if (!row) return undefined;
    return (await open(this.key, row, recordAad(coll, id))) as DataRecord;
  }

  async list(coll: string): Promise<DataRecord[]> {
    const db = this.live();
    const store = this.coll(coll);
    const rows = (await reqP(db.transaction(store, 'readonly').objectStore(store).getAll())) as RecordRow[];
    const out: DataRecord[] = [];
    for (const row of rows) out.push((await open(this.key, row, recordAad(coll, row.id))) as DataRecord);
    return out;
  }

  async put(coll: string, record: NewRecord): Promise<DataRecord> {
    this.live();
    const store = this.coll(coll);
    if (typeof record.id !== 'string' || record.id === '') throw new Error('record.id must be a non-empty string');
    return this.exclusive(async () => {
      const db = this.live();
      const stored: DataRecord = { ...record, id: record.id, updatedAt: Date.now() };
      const row: RecordRow = {
        id: stored.id,
        updatedAt: stored.updatedAt,
        la: stored.updatedAt,
        ...(await seal(this.key, stored, recordAad(coll, stored.id))),
      };
      const opId = crypto.randomUUID();
      const outRow = await this.sealOp(opId, stored.updatedAt, { coll, op: 'put', record: stored });
      const tx = db.transaction([store, OUTBOX, META], 'readwrite');
      const totals = await readTotals(tx);
      await writeRecord(tx, totals, coll, stored.id, row);
      tx.objectStore(OUTBOX).add(outRow);
      tx.objectStore(META).put(totals, TOTALS_KEY);
      await txDone(tx);
      await this.reportBudget(await this.runBudget());
      return stored;
    });
  }

  async delete(coll: string, id: string): Promise<void> {
    this.live();
    const store = this.coll(coll);
    if (typeof id !== 'string' || id === '') throw new Error('id must be a non-empty string');
    return this.exclusive(async () => {
      const db = this.live();
      const ts = Date.now();
      const opId = crypto.randomUUID();
      const outRow = await this.sealOp(opId, ts, { coll, op: 'delete', record: { id, updatedAt: ts } });
      const tx = db.transaction([store, OUTBOX, META], 'readwrite');
      const totals = await readTotals(tx);
      await writeRecord(tx, totals, coll, id, null);
      tx.objectStore(OUTBOX).add(outRow);
      tx.objectStore(META).put(totals, TOTALS_KEY);
      await txDone(tx);
    });
  }

  async outbox(): Promise<OutboxOp[]> {
    const db = this.live();
    const rows = (await reqP(db.transaction(OUTBOX, 'readonly').objectStore(OUTBOX).getAll())) as OutboxRow[];
    const out: OutboxOp[] = [];
    for (const row of rows) {
      const p = (await open(this.key, row, outboxAad(row.id))) as OutboxPayload;
      out.push({ id: row.id, coll: p.coll, op: p.op, record: p.record, ts: row.ts });
    }
    return out;
  }

  async ackOutbox(ids: string[]): Promise<number> {
    this.live();
    const want = new Set(ids);
    return this.exclusive(async () => {
      const db = this.live();
      const read = db.transaction(OUTBOX, 'readonly');
      const outbox = read.objectStore(OUTBOX);
      const keysReq = outbox.getAllKeys();
      const rowsReq = outbox.getAll();
      await txDone(read);
      const keys = keysReq.result;
      const rows = rowsReq.result as OutboxRow[];
      const doomed = keys.filter((_, i) => want.has(rows[i].id));
      if (doomed.length === 0) return 0;
      const write = db.transaction(OUTBOX, 'readwrite');
      for (const k of doomed) write.objectStore(OUTBOX).delete(k);
      await txDone(write);
      return doomed.length;
    });
  }

  async applyRemote(coll: string, records: RemoteRecord[]): Promise<ApplyResult> {
    this.live();
    const store = this.coll(coll);
    for (const r of records) {
      if (typeof r.id !== 'string' || r.id === '' || typeof r.updatedAt !== 'number' || !Number.isFinite(r.updatedAt)) {
        throw new Error('remote records need a string id and a numeric updatedAt');
      }
      if (r.deleted !== undefined && r.deleted !== true) throw new Error('remote record "deleted" must be true when set');
    }
    return this.exclusive(async () => {
      const db = this.live();
      // Pending ops win locally: a record whose id has an unsent op is not written, so the local
      // change cannot vanish before push. The push response carries the server's state.
      const pendingKeys = new Set((await this.outbox()).map((o) => pendingKey(o.coll, o.record.id)));
      let pending = 0;
      // Keep the newest copy per id within the batch.
      const latest = new Map<string, RemoteRecord>();
      for (const r of records) {
        if (pendingKeys.has(pendingKey(coll, r.id))) {
          pending += 1;
          continue;
        }
        const prev = latest.get(r.id);
        if (!prev || r.updatedAt >= prev.updatedAt) latest.set(r.id, r);
      }
      const sealed = new Map<string, RecordRow>();
      for (const r of latest.values()) {
        if (r.deleted) continue;
        sealed.set(r.id, { id: r.id, updatedAt: r.updatedAt, la: Date.now(), ...(await seal(this.key, r, recordAad(coll, r.id))) });
      }
      // Newer-or-equal local rows are kept; the comparison happens inside the write transaction.
      const tx = db.transaction([store, META], 'readwrite');
      const os = tx.objectStore(store);
      const totals = await readTotals(tx);
      let applied = 0;
      for (const r of latest.values()) {
        if (r.deleted) {
          // A remote delete removes the local row only when it is newer than or equal to it.
          // It never stores a marker, and with no local row there is nothing to do.
          const local = (await reqP(os.get(r.id))) as RecordRow | undefined;
          if (!local || local.updatedAt > r.updatedAt) continue;
          await writeRecord(tx, totals, coll, r.id, null);
          applied += 1;
          continue;
        }
        const row = sealed.get(r.id);
        if (row && (await writeRecord(tx, totals, coll, r.id, row, true))) applied += 1;
      }
      tx.objectStore(META).put(totals, TOTALS_KEY);
      await txDone(tx);
      const result: ApplyResult = { applied, skipped: records.length - applied, pending };
      const budget = await this.runBudget();
      await this.reportBudget(budget);
      if (budget.overBudget) return { ...result, overBudget: true, unsent: budget.unsent };
      return result;
    });
  }

  async discardLocal(coll: string, id: string): Promise<void> {
    const store = this.coll(coll);
    if (typeof id !== 'string' || id === '') throw new Error('id must be a non-empty string');
    return this.exclusive(async () => {
      const db = this.live();
      const tx = db.transaction([store, META], 'readwrite');
      const totals = await readTotals(tx);
      await writeRecord(tx, totals, coll, id, null);
      tx.objectStore(META).put(totals, TOTALS_KEY);
      await txDone(tx);
    });
  }

  async pullCursor(): Promise<string | null> {
    const db = this.live();
    const v = await reqP(db.transaction(META, 'readonly').objectStore(META).get(PULL_CURSOR));
    return typeof v === 'string' ? v : null;
  }

  async setPullCursor(cursor: string | null): Promise<void> {
    if (cursor !== null && typeof cursor !== 'string') throw new Error('cursor must be a string or null');
    const db = this.live();
    const tx = db.transaction(META, 'readwrite');
    if (cursor === null) tx.objectStore(META).delete(PULL_CURSOR);
    else tx.objectStore(META).put(cursor, PULL_CURSOR);
    await txDone(tx);
  }

  async lastSyncAt(): Promise<number | null> {
    const db = this.live();
    const v = await reqP(db.transaction(META, 'readonly').objectStore(META).get('lastSyncAt'));
    return typeof v === 'number' ? v : null;
  }

  async markSynced(at: number = Date.now()): Promise<void> {
    const db = this.live();
    const tx = db.transaction(META, 'readwrite');
    tx.objectStore(META).put(at, 'lastSyncAt');
    await txDone(tx);
  }

  async checkExpiry(opts: { maxOfflineDays?: number } = {}): Promise<ExpiryResult> {
    const maxDays = opts.maxOfflineDays ?? 14;
    if (!(maxDays > 0) || !Number.isFinite(maxDays)) throw new Error('maxOfflineDays must be a positive number');
    const db = this.live();
    const created = await reqP(db.transaction(META, 'readonly').objectStore(META).get('createdAt'));
    const base = (await this.lastSyncAt()) ?? (typeof created === 'number' ? created : 0);
    if (Date.now() - base <= maxDays * DAY_MS) return { expired: false };
    const unsent = (await this.outbox()).length;
    if (unsent === 0) {
      await this.wipe();
      return { expired: true, wiped: true };
    }
    return { expired: true, blocked: true, unsent };
  }

  async wipe(): Promise<void> {
    this.closed = true;
    this.db.close();
    await deleteDb(this.dbName);
    untrackDatabase(this.dbName);
  }

  async signOut(opts: { force?: boolean } = {}): Promise<SignOutResult> {
    const unsent = (await this.outbox()).length;
    if (unsent > 0 && !opts.force) return { blocked: true, unsent };
    await this.wipe();
    return { wiped: true, discarded: opts.force ? unsent : 0 };
  }

  async onRevoked(): Promise<{ discarded: number }> {
    const discarded = (await this.outbox()).length;
    await this.wipe();
    return { discarded };
  }

  async exportEncrypted(passphrase: string): Promise<Uint8Array> {
    if (!passphrase) throw new Error('passphrase is required');
    const collections: Record<string, DataRecord[]> = {};
    for (const c of [...this.options.collections].sort()) collections[c] = await this.list(c);
    const payload: ExportPayload = {
      format: 'reika-data-export',
      v: 1,
      store: this.options.name,
      schemaVersion: this.options.schemaVersion,
      exportedAt: Date.now(),
      collections,
      outbox: await this.outbox(),
    };
    return encryptExport(payload, passphrase);
  }

  async usage(): Promise<UsageReport> {
    const db = this.live();
    const tx = db.transaction(META, 'readonly');
    return readTotals(tx);
  }

  /** Full recount by cursor. Totals are kept current by every write, so this is for repair and checks. */
  async recount(): Promise<UsageReport> {
    const db = this.live();
    return recountTotals(db, [...this.options.collections]);
  }

  async pin(coll: string, id: string): Promise<void> {
    this.coll(coll);
    return this.exclusive(async () => {
      const pins = new Set(await this.pinList());
      pins.add(pinKey(coll, id));
      await this.writePins([...pins]);
    });
  }

  async unpin(coll: string, id: string): Promise<void> {
    this.coll(coll);
    return this.exclusive(async () => {
      const pins = new Set(await this.pinList());
      pins.delete(pinKey(coll, id));
      await this.writePins([...pins]);
    });
  }

  private async pinList(): Promise<string[]> {
    const db = this.live();
    const v = await reqP(db.transaction(META, 'readonly').objectStore(META).get(PINS));
    return Array.isArray(v) ? (v as string[]) : [];
  }

  private async writePins(pins: string[]): Promise<void> {
    const db = this.live();
    const tx = db.transaction(META, 'readwrite');
    tx.objectStore(META).put(pins, PINS);
    await txDone(tx);
  }

  /**
   * Evicts LRU synced, unpinned records when over the cap (min of account and module) or the
   * device limit, down to 90% of the limit. Records with a pending outbox op are never evicted.
   * Never throws: the write that triggered it is already committed.
   */
  private async runBudget(): Promise<BudgetReport> {
    try {
      return await this.enforceBudget();
    } catch (err) {
      const capBytes = resolveCapBytes(this.options.budget);
      return { overBudget: true, unsent: 0, bytes: 0, capBytes, error: err instanceof Error ? err.message : String(err) };
    }
  }

  private async enforceBudget(): Promise<BudgetReport> {
    const db = this.live();
    const capBytes = resolveCapBytes(this.options.budget);
    const collections = [...this.options.collections];
    const bytes = (await readTotals(db.transaction(META, 'readonly'))).bytes;
    const ops = await this.outbox();
    const protectedKeys = new Set<string>([...(await this.pinList()), ...ops.map((o) => pinKey(o.coll, o.record.id))]);

    const dev = await deviceState();
    const capNeed = bytes > capBytes ? bytes - TARGET_RATIO * capBytes : 0;
    const deviceNeed = dev.usage !== null && dev.usage > dev.limitBytes ? dev.usage - TARGET_RATIO * dev.limitBytes : 0;
    const needFree = Math.max(capNeed, deviceNeed);

    let freed = 0;
    if (needFree > 0) {
      const victims: ScannedRow[] = [];
      // LRU walk over the lastAccess index; stops as soon as enough bytes are planned.
      await walkLru(db, collections, (r) => {
        if (protectedKeys.has(pinKey(r.coll, r.id))) return 'skip';
        victims.push(r);
        freed += r.bytes;
        return freed >= needFree ? 'stop' : 'take';
      });
      if (victims.length > 0) {
        const colls = [...new Set(victims.map((v) => v.coll))];
        const tx = db.transaction([...colls.map((c) => colStore(c)), META], 'readwrite');
        const totals: Totals = await readTotals(tx);
        for (const v of victims) await writeRecord(tx, totals, v.coll, v.id, null);
        tx.objectStore(META).put(totals, TOTALS_KEY);
        await txDone(tx);
      }
    }
    return { overBudget: needFree > 0 && freed < needFree, unsent: ops.length, bytes, capBytes };
  }

  private async reportBudget(report: BudgetReport): Promise<void> {
    if (!report.overBudget) return;
    const event: OverBudgetEvent = {
      overBudget: true,
      unsent: report.unsent,
      bytes: report.bytes,
      capBytes: report.capBytes,
      ...(report.error ? { error: report.error } : {}),
    };
    try {
      this.options.budget?.onOverBudget?.(event);
    } catch {
      // A throwing app callback must not fail the committed write.
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.db.close();
  }

  private async sealOp(opId: string, ts: number, payload: OutboxPayload): Promise<OutboxRow> {
    return { id: opId, ts, ...(await seal(this.key, payload, outboxAad(opId))) };
  }
}
