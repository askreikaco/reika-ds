import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, createSync } from '../src/index.js';
import type { OutboxOp, Store, SyncPullBatch } from '../src/index.js';
import { settle, stubWindowEvents, waitFor } from './helpers.js';

let userId: string;
let store: Store;
const engines: Array<{ stop(): void }> = [];

beforeEach(async () => {
  userId = `sync-${crypto.randomUUID()}`;
  store = await createStore({ name: 'test-sync', userId, schemaVersion: 1, collections: ['notes'] });
});

afterEach(async () => {
  for (const e of engines.splice(0)) e.stop();
  store.close();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const ackAll = async (ops: OutboxOp[]) => ({ ackIds: ops.map((o) => o.id) });
const noPull = async (): Promise<SyncPullBatch[]> => [];

describe('createSync: push and ack', () => {
  it('flushes the outbox in order and removes only the acknowledged ops', async () => {
    await store.put('notes', { id: 'a', v: 1 });
    await store.put('notes', { id: 'b', v: 2 });
    const push = vi.fn(async (ops: OutboxOp[]) => ({ ackIds: [ops[0].id] })); // server takes the first only
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    await sync.syncNow();
    expect(push.mock.calls[0][0].map((o) => o.record.id)).toEqual(['a', 'b']);
    // The second op is sent again on the next cycle, which the server accepts.
    expect(push.mock.calls.map((c) => c[0].map((o) => o.record.id))).toEqual([['a', 'b'], ['b']]);
    expect(await store.outbox()).toEqual([]);
    expect(sync.state.status).toBe('idle');
    expect(sync.state.queued).toBe(0);
  });

  it('acks everything the server confirms and sends each op once', async () => {
    await store.put('notes', { id: 'a', v: 1 });
    await store.delete('notes', 'a');
    const push = vi.fn(ackAll);
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    await sync.syncNow();
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][0].map((o) => o.op)).toEqual(['put', 'delete']);
    expect(await store.outbox()).toEqual([]);
  });
});

describe('createSync: pull', () => {
  it('first pull gets a null cursor; a bare array applies records and marks synced', async () => {
    const pull = vi.fn(async (): Promise<SyncPullBatch[]> => [
      { coll: 'notes', records: [{ id: 'r1', updatedAt: 5, title: 'from server' }] },
    ]);
    const before = Date.now();
    const sync = createSync(store, { push: ackAll, pull });
    engines.push(sync);
    await sync.syncNow();
    expect(pull).toHaveBeenNthCalledWith(1, null);
    expect((await store.get('notes', 'r1'))?.title).toBe('from server');
    const at = await store.lastSyncAt();
    expect(at).toBeGreaterThanOrEqual(before);
    expect(sync.state.lastSyncAt).toBe(at);
    expect(sync.state.status).toBe('idle');
  });

  it('bare-array fallback: the next cursor is the max updatedAt received, as a string', async () => {
    const pull = vi.fn(async (cursor: string | null): Promise<SyncPullBatch[]> =>
      cursor === null
        ? [
            { coll: 'notes', records: [{ id: 'a', updatedAt: 10 }] },
            { coll: 'notes', records: [{ id: 'b', updatedAt: 30 }, { id: 'c', updatedAt: 20 }] },
          ]
        : [],
    );
    const sync = createSync(store, { push: ackAll, pull });
    engines.push(sync);
    await sync.syncNow();
    expect(await store.pullCursor()).toBe('30');
    await sync.syncNow();
    expect(pull).toHaveBeenLastCalledWith('30');
  });

  it('bare array with no records keeps the previous cursor', async () => {
    await store.setPullCursor('abc');
    const pull = vi.fn(async (): Promise<SyncPullBatch[]> => []);
    const sync = createSync(store, { push: ackAll, pull });
    engines.push(sync);
    await sync.syncNow();
    expect(pull).toHaveBeenCalledWith('abc');
    expect(await store.pullCursor()).toBe('abc');
  });

  it('uses the server cursor as given, not the device clock', async () => {
    const pull = vi.fn(async (cursor: string | null) =>
      cursor === null ? { batches: [{ coll: 'notes', records: [{ id: 'r1', updatedAt: 1e15 }] }], cursor: 'srv-7' } : { batches: [], cursor: 'srv-8' },
    );
    const sync = createSync(store, { push: ackAll, pull });
    engines.push(sync);
    // The initial cycle and the one queued by syncNow() run in order, each with the cursor before it.
    await sync.syncNow();
    expect(pull.mock.calls.map((c) => c[0])).toEqual([null, 'srv-7']);
    expect(await store.pullCursor()).toBe('srv-8');
  });

  it('persists the cursor across engine restarts', async () => {
    const pull = vi.fn(async (cursor: string | null) =>
      cursor === null ? { batches: [], cursor: 'persisted-1' } : { batches: [], cursor },
    );
    const first = createSync(store, { push: ackAll, pull });
    await first.syncNow();
    first.stop();
    // Restart: close the store and open the same account again, then a new engine.
    store.close();
    store = await createStore({ name: 'test-sync', userId, schemaVersion: 1, collections: ['notes'] });
    const second = createSync(store, { push: ackAll, pull });
    engines.push(second);
    await second.syncNow();
    expect(pull).toHaveBeenLastCalledWith('persisted-1');
  });

  it('a wipe removes the cursor with the database', async () => {
    await store.setPullCursor('gone-soon');
    await store.signOut({ force: true });
    store = await createStore({ name: 'test-sync', userId, schemaVersion: 1, collections: ['notes'] });
    expect(await store.pullCursor()).toBeNull();
  });

  it('merges pulled records last-write-wins: a newer local copy is kept', async () => {
    const local = await store.put('notes', { id: 'r1', title: 'local' });
    const pull = async (): Promise<SyncPullBatch[]> => [
      { coll: 'notes', records: [{ id: 'r1', updatedAt: local.updatedAt - 1000, title: 'old remote' }] },
    ];
    const sync = createSync(store, { push: ackAll, pull });
    engines.push(sync);
    await sync.syncNow();
    expect((await store.get('notes', 'r1'))?.title).toBe('local');
  });
});

describe('createSync: backoff', () => {
  it('retries after failures with doubling delays, caps at 5 min, and recovers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    // random() = 1 makes the jittered delay equal to the full exponential step.
    vi.spyOn(Math, 'random').mockReturnValue(1);
    await store.put('notes', { id: 'a', v: 1 });
    let calls = 0;
    const push = vi.fn(async (ops: OutboxOp[]) => {
      calls += 1;
      if (calls <= 10) throw new Error('server down');
      return { ackIds: ops.map((o) => o.id) };
    });
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    // A failed cycle sets status 'error' and schedules its retry in the same step, so waiting for
    // that state means the retry timer exists before the fake clock moves.
    await waitFor(() => push.mock.calls.length >= 1 && sync.state.status === 'error');
    expect(sync.state.error).toBe('server down');

    // Failure k waits min(5 min, 1 s * 2^(k-1)): 1 s, 2 s, 4 s ... 256 s, then 5 min (not 512 s).
    const delays = [1_000, 2_000, 4_000, 8_000, 16_000, 32_000, 64_000, 128_000, 256_000, 300_000];
    for (let k = 1; k <= delays.length; k++) {
      await vi.advanceTimersByTimeAsync(delays[k - 1] - 1);
      await settle();
      expect(push).toHaveBeenCalledTimes(k);
      await vi.advanceTimersByTimeAsync(1);
      const last = k === delays.length;
      await waitFor(() => push.mock.calls.length === k + 1 && sync.state.status === (last ? 'idle' : 'error'));
    }
    expect(sync.state.error).toBeUndefined();
    expect(await store.outbox()).toEqual([]);
  });

  it('jitters the delay between half and all of the step', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await store.put('notes', { id: 'a', v: 1 });
    const push = vi.fn(async () => {
      throw new Error('down');
    });
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    await waitFor(() => push.mock.calls.length >= 1 && sync.state.status === 'error');
    await vi.advanceTimersByTimeAsync(499);
    await settle();
    expect(push).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await waitFor(() => push.mock.calls.length === 2);
    expect(push).toHaveBeenCalledTimes(2);
  });
});

describe('createSync: offline pause', () => {
  it('does not push while offline and resumes on the online event', async () => {
    const bus = stubWindowEvents();
    const nav = { onLine: false };
    vi.stubGlobal('navigator', nav);
    await store.put('notes', { id: 'a', v: 1 });
    const push = vi.fn(ackAll);
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    await settle();
    expect(sync.state.status).toBe('offline');
    expect(push).not.toHaveBeenCalled();

    nav.onLine = true;
    bus.dispatchEvent(new Event('online'));
    await waitFor(() => push.mock.calls.length === 1);
    await settle();
    expect(sync.state.status).toBe('idle');
    expect(await store.outbox()).toEqual([]);
  });

  it('reports offline when the browser goes offline mid-session, and stops calling push', async () => {
    const bus = stubWindowEvents();
    const nav = { onLine: true };
    vi.stubGlobal('navigator', nav);
    await store.put('notes', { id: 'a', v: 1 });
    const push = vi.fn(ackAll);
    const sync = createSync(store, { push, pull: noPull });
    engines.push(sync);
    await settle();
    expect(sync.state.status).toBe('idle');
    expect(push).toHaveBeenCalledTimes(1);

    nav.onLine = false;
    bus.dispatchEvent(new Event('offline'));
    expect(sync.state.status).toBe('offline');
    await store.put('notes', { id: 'b', v: 2 });
    await sync.syncNow();
    expect(push).toHaveBeenCalledTimes(1); // nothing is sent while offline
    expect(sync.state.status).toBe('offline');
    expect(sync.state.queued).toBe(1);
  });
});

describe('createSync: single-flight', () => {
  it('runs one cycle at a time and shares the promise of a cycle in flight', async () => {
    await store.put('notes', { id: 'a', v: 1 });
    let active = 0;
    let maxActive = 0;
    let release: () => void = () => undefined;
    const push = vi.fn(async (ops: OutboxOp[]) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise<void>((r) => (release = r));
      active -= 1;
      return { ackIds: ops.map((o) => o.id) };
    });
    const pull = vi.fn(noPull);
    const sync = createSync(store, { push, pull });
    engines.push(sync);
    await waitFor(() => push.mock.calls.length === 1);

    const p1 = sync.syncNow();
    const p2 = sync.syncNow();
    expect(p1).toBe(p2);
    release();
    await Promise.all([p1, p2]);

    expect(maxActive).toBe(1);
    expect(push).toHaveBeenCalledTimes(1);
    // The calls made during the cycle are served by one more cycle after it, not run in parallel.
    expect(pull).toHaveBeenCalledTimes(2);
    expect(sync.state.status).toBe('idle');
  });
});

describe('createSync: lifecycle', () => {
  it('stop() removes listeners, cancels timers and ignores later calls', async () => {
    const bus = stubWindowEvents();
    const nav = { onLine: false };
    vi.stubGlobal('navigator', nav);
    await store.put('notes', { id: 'a', v: 1 });
    const push = vi.fn(ackAll);
    const sync = createSync(store, { push, pull: noPull });
    await settle();
    sync.stop();
    nav.onLine = true;
    bus.dispatchEvent(new Event('online'));
    await settle();
    await sync.syncNow();
    expect(push).not.toHaveBeenCalled();
  });

  it('subscribe delivers snapshots and unsubscribe stops them; onState sees each change', async () => {
    await store.put('notes', { id: 'a', v: 1 });
    const seen: string[] = [];
    const onState = vi.fn((s: { status: string }) => seen.push(s.status));
    const sync = createSync(store, { push: ackAll, pull: noPull, onState });
    engines.push(sync);
    const got: string[] = [];
    const off = sync.subscribe((s) => got.push(s.status));
    await sync.syncNow();
    expect(got).toContain('syncing');
    expect(got.at(-1)).toBe('idle');
    off();
    const n = got.length;
    await sync.syncNow();
    expect(got.length).toBe(n);
    expect(seen).toContain('syncing');
  });

  it('rejects an invalid interval', async () => {
    expect(() => createSync(store, { push: ackAll, pull: noPull, intervalMs: 0 })).toThrow(/intervalMs/);
  });
});
