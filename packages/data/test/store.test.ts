import { describe, it, expect, beforeEach } from 'vitest';
import { createStore, decryptExport } from '../src/index.js';
import type { DataRecord, Store } from '../src/index.js';

const DAY = 24 * 60 * 60 * 1000;
const MARKER = 'MARKER-PLAINTEXT-7f3a9c';
let userId: string;
const opts = (u: string) => ({ name: 'test-store', userId: u, schemaVersion: 1, collections: ['notes', 'tasks'] });

beforeEach(() => {
  userId = `user-${crypto.randomUUID()}`;
});

async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Every byte the browser would persist for the object store (values, not keys). */
function rawBytes(value: unknown): Uint8Array {
  const parts: Uint8Array[] = [];
  const walk = (v: unknown): void => {
    if (v instanceof ArrayBuffer) parts.push(new Uint8Array(v));
    else if (ArrayBuffer.isView(v)) parts.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    else if (typeof v === 'string') parts.push(new TextEncoder().encode(v));
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(value);
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function contains(hay: Uint8Array, needle: string): boolean {
  const n = new TextEncoder().encode(needle);
  outer: for (let i = 0; i + n.length <= hay.length; i++) {
    for (let j = 0; j < n.length; j++) if (hay[i + j] !== n[j]) continue outer;
    return true;
  }
  return false;
}

async function readRawValues(u: string, coll: string): Promise<unknown[]> {
  const hash = await sha256Hex(u);
  const name = `reika-data:test-store:${hash}`;
  const db = await new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open(name);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  try {
    const values = await new Promise<unknown[]>((res, rej) => {
      const r = db.transaction(`col:${coll}`, 'readonly').objectStore(`col:${coll}`).getAll();
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return values;
  } finally {
    db.close();
  }
}

describe('put / get / list', () => {
  it('round-trips a record and lists it', async () => {
    const s: Store = await createStore(opts(userId));
    const saved = await s.put('notes', { id: 'n1', title: 'hello', body: MARKER });
    expect(saved.updatedAt).toBeTypeOf('number');
    const got = await s.get('notes', 'n1');
    expect(got).toEqual(saved);
    const all = await s.list('notes');
    expect(all.map((r: DataRecord) => r.id)).toEqual(['n1']);
    expect(await s.get('notes', 'missing')).toBeUndefined();
    s.close();
  });

  it('stores record values as ciphertext (raw IndexedDB bytes do not contain the plaintext)', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'n1', body: MARKER });
    s.close();
    const raw = await readRawValues(userId, 'notes');
    expect(raw).toHaveLength(1);
    expect(contains(rawBytes(raw[0]), MARKER)).toBe(false);
    // Only id and updatedAt are clear.
    const row = raw[0] as { id: string; updatedAt: number };
    expect(row.id).toBe('n1');
    expect(row.updatedAt).toBeTypeOf('number');
  });
});

describe('outbox', () => {
  it('appends put and delete ops in order and acks by op id', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'a', v: 1 });
    await s.put('notes', { id: 'b', v: 2 });
    await s.delete('notes', 'a');
    const ops = await s.outbox();
    expect(ops.map((o) => [o.coll, o.op, o.record.id])).toEqual([
      ['notes', 'put', 'a'],
      ['notes', 'put', 'b'],
      ['notes', 'delete', 'a'],
    ]);
    expect(await s.list('notes')).toHaveLength(1);
    const removed = await s.ackOutbox([ops[0].id, ops[1].id, 'unknown']);
    expect(removed).toBe(2);
    const left = await s.outbox();
    expect(left.map((o) => o.op)).toEqual(['delete']);
    s.close();
  });

  it('keeps outbox payloads encrypted at rest', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'x', body: MARKER });
    s.close();
    const hash = await sha256Hex(userId);
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open(`reika-data:test-store:${hash}`);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const rows = await new Promise<unknown[]>((res) => {
      const r = db.transaction('outbox', 'readonly').objectStore('outbox').getAll();
      r.onsuccess = () => res(r.result);
    });
    db.close();
    expect(rows).toHaveLength(1);
    expect(contains(rawBytes(rows[0]), MARKER)).toBe(false);
  });
});

describe('multi-account isolation', () => {
  it('two accounts on the same store name do not see each other, and wipe() of one leaves the other intact', async () => {
    const other = `user-${crypto.randomUUID()}`;
    const a = await createStore(opts(userId));
    const b = await createStore(opts(other));
    await a.put('notes', { id: 'shared-id', owner: 'a' });
    await b.put('notes', { id: 'b-only', owner: 'b' });

    expect((await b.list('notes')).map((r) => r.id)).toEqual(['b-only']);
    expect(await b.get('notes', 'shared-id')).toBeUndefined();

    await a.wipe();
    await expect(a.list('notes')).rejects.toThrow();
    expect((await b.list('notes')).map((r) => r.id)).toEqual(['b-only']);
    expect((await b.outbox()).length).toBe(1);
    b.close();
  });
});

describe('delete validation', () => {
  it('rejects an empty or non-string id, like put', async () => {
    const s = await createStore(opts(userId));
    await expect(s.delete('notes', '')).rejects.toThrow(/non-empty string/);
    await expect(s.delete('notes', 42 as unknown as string)).rejects.toThrow(/non-empty string/);
    expect(await s.outbox()).toEqual([]);
    s.close();
  });
});

describe('applyRemote (last-write-wins)', () => {
  it('applies newer remote records and skips older or equal ones; leaves the outbox alone', async () => {
    const s = await createStore(opts(userId));
    const local = await s.put('notes', { id: 'n1', v: 'local' });
    // Ack the local op first: an unsent op makes its id pending, and pending ids are skipped (see the pending-wins tests).
    await s.ackOutbox((await s.outbox()).map((o) => o.id));
    const before = (await s.outbox()).length;

    const older = { id: 'n1', v: 'old', updatedAt: local.updatedAt - 60_000 };
    const newer = { id: 'n1', v: 'new', updatedAt: local.updatedAt + 60_000 };
    const fresh = { id: 'n2', v: 'fresh', updatedAt: Date.now() - 1000 };

    expect(await s.applyRemote('notes', [older])).toEqual({ applied: 0, skipped: 1, pending: 0 });
    expect((await s.get('notes', 'n1'))?.v).toBe('local');

    expect(await s.applyRemote('notes', [newer, fresh])).toEqual({ applied: 2, skipped: 0, pending: 0 });
    expect((await s.get('notes', 'n1'))?.v).toBe('new');
    expect((await s.get('notes', 'n2'))?.v).toBe('fresh');

    expect(await s.applyRemote('notes', [{ ...newer, updatedAt: newer.updatedAt }])).toEqual({ applied: 0, skipped: 1, pending: 0 });
    expect((await s.outbox()).length).toBe(before);
    s.close();
  });
});

describe('checkExpiry', () => {
  it('is fresh within 14 days of the last sync', async () => {
    const s = await createStore(opts(userId));
    await s.markSynced(Date.now() - 13 * DAY);
    expect(await s.checkExpiry()).toEqual({ expired: false });
    expect(await s.lastSyncAt()).toBeTypeOf('number');
    s.close();
  });

  it('blocks (does not wipe) when expired with unsent ops', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'pending', v: 1 });
    await s.markSynced(Date.now() - 15 * DAY);
    expect(await s.checkExpiry()).toEqual({ expired: true, blocked: true, unsent: 1 });
    expect(await s.get('notes', 'pending')).toBeDefined();
    s.close();
  });

  it('wipes when expired and the outbox is empty', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'done', v: 1 });
    const ops = await s.outbox();
    await s.ackOutbox(ops.map((o) => o.id));
    await s.markSynced(Date.now() - 15 * DAY);
    expect(await s.checkExpiry({ maxOfflineDays: 14 })).toEqual({ expired: true, wiped: true });
    await expect(s.list('notes')).rejects.toThrow();
    const again = await createStore(opts(userId));
    expect(await again.list('notes')).toEqual([]);
    again.close();
  });
});

describe('signOut', () => {
  it('is blocked with unsent ops and does not wipe', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'pending', v: 1 });
    expect(await s.signOut()).toEqual({ blocked: true, unsent: 1 });
    expect(await s.get('notes', 'pending')).toBeDefined();
    s.close();
  });

  it('force wipes and reports the discarded count', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'a', v: 1 });
    await s.put('tasks', { id: 'b', v: 2 });
    expect(await s.signOut({ force: true })).toEqual({ wiped: true, discarded: 2 });
    const fresh = await createStore(opts(userId));
    expect(await fresh.list('notes')).toEqual([]);
    expect(await fresh.outbox()).toEqual([]);
    fresh.close();
  });

  it('wipes with an empty outbox and reports discarded 0', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'done', v: 1 });
    await s.ackOutbox((await s.outbox()).map((o) => o.id));
    expect(await s.signOut()).toEqual({ wiped: true, discarded: 0 });
    await expect(s.list('notes')).rejects.toThrow();
  });
});

describe('onRevoked', () => {
  it('wipes immediately and reports discarded outbox ops', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'a', v: 1 });
    await s.put('tasks', { id: 'b', v: 2 });
    expect(await s.onRevoked()).toEqual({ discarded: 2 });
    await expect(s.get('notes', 'a')).rejects.toThrow();
    const fresh = await createStore(opts(userId));
    expect(await fresh.list('notes')).toEqual([]);
    expect(await fresh.outbox()).toEqual([]);
    fresh.close();
  });
});

describe('exportEncrypted', () => {
  it('decrypts with the right passphrase and fails with a wrong one', async () => {
    const s = await createStore(opts(userId));
    await s.put('notes', { id: 'e1', body: MARKER });
    const blob = await s.exportEncrypted('correct horse battery');
    expect(contains(blob, MARKER)).toBe(false);

    const payload = await decryptExport(blob, 'correct horse battery');
    expect(payload.format).toBe('reika-data-export');
    expect(payload.collections.notes.map((r) => r.id)).toEqual(['e1']);
    expect(payload.outbox.map((o) => o.op)).toEqual(['put']);

    await expect(decryptExport(blob, 'wrong passphrase')).rejects.toThrow(/wrong passphrase/);
    s.close();
  });
});

describe('first open in many tabs at once', () => {
  it('every tab opens, and all share one key', async () => {
    const stores = await Promise.all(Array.from({ length: 8 }, () => createStore(opts(userId))));
    await stores[0]!.put('notes', { id: 'n1', updatedAt: 1, text: MARKER });
    for (const s of stores) expect(await s.get('notes', 'n1')).toMatchObject({ text: MARKER });
    for (const s of stores) s.close();
  });
});
