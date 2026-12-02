import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, createSync } from '../src/index.js';
import type { OutboxOp, Store, SyncEngine } from '../src/index.js';
import { waitFor } from './helpers.js';

const engines: SyncEngine[] = [];
let userId: string;
let store: Store;
const cfg = (u: string, extra: Record<string, unknown> = {}) => ({
  name: 'test-outbox',
  userId: u,
  schemaVersion: 1,
  collections: ['notes', 'tasks'],
  ...extra,
});

beforeEach(async () => {
  userId = `outbox-${crypto.randomUUID()}`;
  store = await createStore(cfg(userId));
});

afterEach(() => {
  for (const e of engines.splice(0)) e.stop();
  store.close();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const ackAll = async (s: Store): Promise<void> => {
  await s.ackOutbox((await s.outbox()).map((o) => o.id));
};
const noPush = async () => ({ ackIds: [] as string[] });
const noPull = async () => [];
const engine = (s: Store, opts: Parameters<typeof createSync>[1]): SyncEngine => {
  const e = createSync(s, opts);
  engines.push(e);
  return e;
};

describe('remote deletes', () => {
  it('a newer remote delete removes the local row', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'a' });
    await ackAll(store);
    const res = await store.applyRemote('notes', [{ id: 'n1', updatedAt: local.updatedAt + 1000, deleted: true }]);
    expect(res).toEqual({ applied: 1, skipped: 0, pending: 0 });
    expect(await store.get('notes', 'n1')).toBeUndefined();
    expect((await store.usage()).records).toBe(0);
  });

  it('an older remote delete is skipped and the row stays', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'a' });
    await ackAll(store);
    const res = await store.applyRemote('notes', [{ id: 'n1', updatedAt: local.updatedAt - 1000, deleted: true }]);
    expect(res).toEqual({ applied: 0, skipped: 1, pending: 0 });
    expect((await store.get('notes', 'n1'))?.v).toBe('a');
  });

  it('a remote delete with no local row is skipped and stores no marker', async () => {
    const res = await store.applyRemote('notes', [{ id: 'ghost', updatedAt: Date.now(), deleted: true }]);
    expect(res).toEqual({ applied: 0, skipped: 1, pending: 0 });
    expect(await store.list('notes')).toEqual([]);
    expect((await store.usage()).records).toBe(0);
  });

  it('rejects a deleted flag other than true', async () => {
    await expect(
      store.applyRemote('notes', [{ id: 'x', updatedAt: 1, deleted: false as unknown as true }]),
    ).rejects.toThrow(/deleted/);
  });
});

describe('pending ops win locally', () => {
  it('a remote put for an id with an unsent op is skipped and counted in pending', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'local' });
    const res = await store.applyRemote('notes', [{ id: 'n1', v: 'remote', updatedAt: local.updatedAt + 60_000 }]);
    expect(res).toEqual({ applied: 0, skipped: 1, pending: 1 });
    expect((await store.get('notes', 'n1'))?.v).toBe('local');
  });

  it('a remote delete for an id with an unsent op is skipped too', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'local' });
    const res = await store.applyRemote('notes', [{ id: 'n1', updatedAt: local.updatedAt + 60_000, deleted: true }]);
    expect(res).toEqual({ applied: 0, skipped: 1, pending: 1 });
    expect((await store.get('notes', 'n1'))?.v).toBe('local');
  });

  it('the pending rule is per collection', async () => {
    await store.put('notes', { id: 'n1', v: 'local' });
    const res = await store.applyRemote('tasks', [{ id: 'n1', v: 'task', updatedAt: Date.now() + 1000 }]);
    expect(res).toEqual({ applied: 1, skipped: 0, pending: 0 });
  });

  it('after the op is acked, the server record applies', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'local' });
    await ackAll(store);
    const res = await store.applyRemote('notes', [{ id: 'n1', v: 'remote', updatedAt: local.updatedAt + 60_000 }]);
    expect(res).toEqual({ applied: 1, skipped: 0, pending: 0 });
    expect((await store.get('notes', 'n1'))?.v).toBe('remote');
  });
});

describe('sync: per-op rejects', () => {
  it('a rejected op with a record leaves the outbox and restores the server state', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'local' });
    const onReject = vi.fn();
    // The server copy is older than the local write, so only the discard-then-apply restore puts it back.
    const push = vi.fn(async (ops: OutboxOp[]) => ({
      ackIds: [],
      rejected: [{ id: ops[0].id, reason: 'conflict', record: { id: 'n1', v: 'server', updatedAt: local.updatedAt - 500 } }],
    }));
    const sync = engine(store, { push, pull: noPull, onReject });
    await sync.syncNow();
    expect(push).toHaveBeenCalledTimes(1);
    expect(await store.outbox()).toEqual([]);
    expect((await store.get('notes', 'n1'))?.v).toBe('server');
    expect(onReject).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledWith({ op: expect.objectContaining({ op: 'put', coll: 'notes' }), reason: 'conflict' });
  });

  it('a rejected put without a record keeps the local row by default', async () => {
    await store.put('notes', { id: 'n1', v: 'local' });
    const onReject = vi.fn();
    const push = vi.fn(async (ops: OutboxOp[]) => ({ ackIds: [], rejected: [{ id: ops[0].id, reason: 'nope' }] }));
    const sync = engine(store, { push, pull: noPull, onReject });
    await sync.syncNow();
    expect((await store.get('notes', 'n1'))?.v).toBe('local');
    expect(await store.outbox()).toEqual([]);
    expect(onReject).toHaveBeenCalledWith({ op: expect.objectContaining({ op: 'put' }), reason: 'nope' });
  });

  it("onReject returning 'discard' removes the row of a rejected put without a record", async () => {
    await store.put('notes', { id: 'n1', v: 'local' });
    const push = vi.fn(async (ops: OutboxOp[]) => ({ ackIds: [], rejected: [{ id: ops[0].id, reason: 'create refused' }] }));
    const sync = engine(store, { push, pull: noPull, onReject: () => 'discard' });
    await sync.syncNow();
    expect(await store.get('notes', 'n1')).toBeUndefined();
    expect(await store.outbox()).toEqual([]);
  });

  it('a throwing onReject keeps the row', async () => {
    await store.put('notes', { id: 'n1', v: 'local' });
    const push = vi.fn(async (ops: OutboxOp[]) => ({ ackIds: [], rejected: [{ id: ops[0].id, reason: 'nope' }] }));
    const sync = engine(store, {
      push,
      pull: noPull,
      onReject: () => {
        throw new Error('boom');
      },
    });
    await sync.syncNow();
    expect((await store.get('notes', 'n1'))?.v).toBe('local');
    expect(await store.outbox()).toEqual([]);
  });

  it('a tombstone in rejected removes the local row (server delete vs pending local update)', async () => {
    const local = await store.put('notes', { id: 'n1', v: 'local' });
    const push = vi.fn(async (ops: OutboxOp[]) => ({
      ackIds: [],
      rejected: [{ id: ops[0].id, reason: 'gone', record: { id: 'n1', updatedAt: local.updatedAt + 1, deleted: true as const } }],
    }));
    const sync = engine(store, { push, pull: noPull });
    await sync.syncNow();
    expect(await store.get('notes', 'n1')).toBeUndefined();
    expect(await store.outbox()).toEqual([]);
    expect((await store.usage()).records).toBe(0);
  });

  it('an unacked op keeps lastSyncAt where it was and stays queued', async () => {
    await store.markSynced(1000);
    await store.put('notes', { id: 'n1', v: 'local' });
    const push = vi.fn(noPush);
    const sync = engine(store, { push, pull: noPull });
    await sync.syncNow();
    expect(await store.lastSyncAt()).toBe(1000);
    expect(sync.state.status).toBe('idle');
    expect((await store.outbox()).length).toBe(1);
  });
});

describe('sync: reject restore never erases newer local intent', () => {
  it('an earlier rejected op does not erase a later acked op for the same record', async () => {
    await store.put('notes', { id: 'x', v: 'A' });
    await store.put('notes', { id: 'x', v: 'B' });
    const push = vi.fn(async (ops: OutboxOp[]) => ({
      ackIds: [ops[1].id],
      rejected: [{ id: ops[0].id, reason: 'old', record: { id: 'x', v: 'server', updatedAt: 1 } }],
    }));
    const sync = engine(store, { push, pull: noPull });
    await sync.syncNow();
    expect((await store.get('notes', 'x'))?.v).toBe('B');
    expect(await store.outbox()).toEqual([]);
  });

  it('an op enqueued while the push is in flight keeps its local row and stays queued', async () => {
    await store.put('notes', { id: 'x', v: 'A' });
    const onReject = vi.fn();
    let first = true;
    const push = vi.fn(async (ops: OutboxOp[]) => {
      if (!first) return { ackIds: [] as string[] }; // later cycles accept nothing, so the new op stays queued
      first = false;
      await store.put('notes', { id: 'x', v: 'user-edit' });
      return { ackIds: [] as string[], rejected: [{ id: ops[0].id, reason: 'old', record: { id: 'x', v: 'server', updatedAt: 1 } }] };
    });
    const sync = engine(store, { push, pull: noPull, onReject });
    await sync.syncNow();
    expect((await store.get('notes', 'x'))?.v).toBe('user-edit');
    const left = await store.outbox();
    expect(left.length).toBe(1);
    expect(left[0].record.v).toBe('user-edit');
    expect(onReject).toHaveBeenCalledTimes(1);
  });
});

describe('sync: pull paging', () => {
  it('pulls while hasMore is true and stops after the last page', async () => {
    let n = 0;
    const pull = vi.fn(async (_cursor: string | null) => {
      n += 1;
      return { batches: [], cursor: `c${n}`, hasMore: n < 3 };
    });
    const sync = engine(store, { push: noPush, pull });
    await waitFor(() => sync.state.lastSyncAt !== null);
    expect(pull.mock.calls.map((c) => c[0])).toEqual([null, 'c1', 'c2']);
    expect(await store.pullCursor()).toBe('c3');
  });

  it('stops at maxPullPages and does not mark synced while more is waiting', async () => {
    let n = 0;
    const pull = vi.fn(async () => {
      n += 1;
      return { batches: [], cursor: `p${n}`, hasMore: true };
    });
    const sync = engine(store, { push: noPush, pull, maxPullPages: 2 });
    await waitFor(() => pull.mock.calls.length >= 2 && sync.state.status === 'idle');
    expect(pull).toHaveBeenCalledTimes(2);
    expect(await store.pullCursor()).toBe('p2');
    expect(await store.lastSyncAt()).toBeNull();
    expect(sync.state.lastSyncAt).toBeNull();
  });

  it('a cursor that does not move stops the loop and does not mark synced', async () => {
    await store.setPullCursor('same');
    const pull = vi.fn(async () => ({ batches: [], cursor: 'same', hasMore: true }));
    const sync = engine(store, { push: noPush, pull });
    await waitFor(() => pull.mock.calls.length >= 1 && sync.state.status === 'idle');
    expect(pull).toHaveBeenCalledTimes(1);
    expect(await store.lastSyncAt()).toBeNull();
  });
});

describe('tenant scope', () => {
  const sha = async (t: string): Promise<string> =>
    Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');

  it('no scope keeps the original database name; a scope gets its own database', async () => {
    const u = `scope-${crypto.randomUUID()}`;
    const plain = await createStore({ name: 'test-scope', userId: u, schemaVersion: 1, collections: ['notes'] });
    const orgA = await createStore({ name: 'test-scope', userId: u, schemaVersion: 1, collections: ['notes'], scope: 'org-a' });
    const orgB = await createStore({ name: 'test-scope', userId: u, schemaVersion: 1, collections: ['notes'], scope: 'org-b' });
    const names = (await indexedDB.databases()).map((d) => d.name);
    expect(names).toContain(`reika-data:test-scope:${await sha(u)}`);
    expect(names).toContain(`reika-data:test-scope:${await sha(`${u}\u0000org-a`)}`);
    expect(names).toContain(`reika-data:test-scope:${await sha(`${u}\u0000org-b`)}`);
    await orgA.put('notes', { id: 'n1', v: 1 });
    expect(await orgB.get('notes', 'n1')).toBeUndefined();
    expect(await plain.get('notes', 'n1')).toBeUndefined();
    plain.close();
    orgA.close();
    orgB.close();
  });

  it('validates scope: non-empty and at most 128 characters', async () => {
    const base = { name: 'test-scope', userId: 'x', schemaVersion: 1, collections: ['notes'] };
    await expect(createStore({ ...base, scope: '' })).rejects.toThrow(/scope/);
    await expect(createStore({ ...base, scope: 'x'.repeat(129) })).rejects.toThrow(/scope/);
  });
});
