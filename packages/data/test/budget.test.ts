import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, getDeviceLimitMB, requestPersist, setDeviceLimitMB } from '../src/index';
import type { OverBudgetEvent, Store } from '../src/index';

const BIG = 'x'.repeat(1000);
const MB = 1024 * 1024;
let userId: string;

beforeEach(() => {
  userId = `budget-${crypto.randomUUID()}`;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(1_000_000);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Each call advances the clock, so lastAccess values are strictly ordered. */
const tick = (): void => {
  vi.setSystemTime(Date.now() + 1000);
};

/** Store with a small account cap (about 20 KB) so a few dozen records trigger eviction. */
const small = (extra: Partial<{ onOverBudget: (e: OverBudgetEvent) => void; module: string }> = {}) =>
  createStore({
    name: 'test-store',
    userId,
    schemaVersion: 1,
    collections: ['notes', 'tasks'],
    budget: { accountMB: 0.02, ...extra },
  });

async function putAndAck(s: Store, coll: string, id: string): Promise<void> {
  await s.put(coll, { id, body: BIG });
  const pending = (await s.outbox()).filter((o) => o.record.id === id);
  await s.ackOutbox(pending.map((o) => o.id));
  tick();
}

function stubStorage(opts: { usage?: number; quota?: number; persist?: () => Promise<boolean> } = {}) {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  const storage = {
    estimate: vi.fn(async () => ({ usage: opts.usage ?? 0, quota: opts.quota ?? 10_000 * MB })),
    persist: vi.fn(opts.persist ?? (async () => true)),
  };
  vi.stubGlobal('navigator', { storage });
  return { store, storage };
}

describe('LRU eviction', () => {
  it('evicts the least recently used synced record first; a get counts as use', async () => {
    const s = await small();
    for (let i = 0; i < 5; i++) await putAndAck(s, 'notes', `r${i}`);
    await s.get('notes', 'r0'); // r0 becomes the most recently used
    tick();
    for (let i = 5; i < 20; i++) await putAndAck(s, 'notes', `r${i}`);

    expect(await s.get('notes', 'r1')).toBeUndefined();
    expect(await s.get('notes', 'r0')).toBeDefined();
    expect((await s.usage()).bytes).toBeLessThanOrEqual(0.02 * MB);
    s.close();
  });
});

describe('pin and outbox protection', () => {
  it('never evicts a pinned record, and unpin makes it evictable again', async () => {
    const s = await small();
    await putAndAck(s, 'notes', 'keep');
    await s.pin('notes', 'keep');
    for (let i = 0; i < 25; i++) await putAndAck(s, 'notes', `f${i}`);
    expect(await s.get('notes', 'keep')).toBeDefined();

    await s.unpin('notes', 'keep');
    for (let i = 0; i < 25; i++) await putAndAck(s, 'notes', `g${i}`);
    expect(await s.get('notes', 'keep')).toBeUndefined();
    s.close();
  });

  it('never evicts a record that still has a pending outbox op', async () => {
    const s = await small();
    await s.put('notes', { id: 'unsent', body: BIG }); // not acknowledged
    tick();
    for (let i = 0; i < 25; i++) await putAndAck(s, 'notes', `f${i}`);
    expect(await s.get('notes', 'unsent')).toBeDefined();
    const ops = await s.outbox();
    expect(ops.map((o) => o.record.id)).toContain('unsent');
    s.close();
  });
});

describe('overBudget reporting', () => {
  it('reports overBudget with the unsent count and still accepts every write', async () => {
    const events: OverBudgetEvent[] = [];
    const s = await small({ onOverBudget: (e) => events.push(e) });
    for (let i = 0; i < 30; i++) await s.put('notes', { id: `u${i}`, body: BIG }); // none acknowledged

    expect(events.length).toBeGreaterThan(0);
    const last = events[events.length - 1];
    expect(last).toMatchObject({ overBudget: true, capBytes: 0.02 * MB });
    expect(last.unsent).toBe(30);
    expect((await s.outbox()).length).toBe(30);
    expect((await s.list('notes')).length).toBe(30);
    s.close();
  });

  it('applyRemote returns overBudget and unsent when local unsent writes fill the cap', async () => {
    const s = await small();
    for (let i = 0; i < 25; i++) await s.put('notes', { id: `u${i}`, body: BIG });
    const remote = Array.from({ length: 5 }, (_, i) => ({ id: `srv${i}`, body: BIG, updatedAt: Date.now() }));
    const res = await s.applyRemote('notes', remote);
    expect(res).toMatchObject({ applied: 5, skipped: 0, overBudget: true });
    expect(res.unsent).toBe(25);
    expect((await s.outbox()).length).toBe(25);
    s.close();
  });

  it('a within-budget applyRemote carries no overBudget key', async () => {
    const s = await small();
    const res = await s.applyRemote('notes', [{ id: 'a', body: 'hi', updatedAt: Date.now() }]);
    expect(res).toEqual({ applied: 1, skipped: 0 });
    s.close();
  });

  it('device limit over: evicts synced records and reports overBudget if that is not enough', async () => {
    const { storage } = stubStorage({ usage: 60 * MB, quota: 10_000 * MB });
    const events: OverBudgetEvent[] = [];
    const s = await createStore({
      name: 'test-store',
      userId,
      schemaVersion: 1,
      collections: ['notes'],
      budget: { onOverBudget: (e) => events.push(e) },
    });
    for (let i = 0; i < 3; i++) await putAndAck(s, 'notes', `d${i}`);
    expect(events).toEqual([]); // 60 MB is under the 200 MB default device limit
    // Origin usage stays at 60 MB in the stub, above the 50 MB choice: synced records go, and
    // the report says the device is still over budget.
    await setDeviceLimitMB(50);
    await s.put('notes', { id: 'trigger', body: 'x' });
    expect(storage.estimate).toHaveBeenCalled();
    expect(events.length).toBe(1);
    expect(events[0]).toMatchObject({ overBudget: true, unsent: 1 });
    expect(await s.get('notes', 'd0')).toBeUndefined();
    expect(await s.get('notes', 'trigger')).toBeDefined();
    s.close();
  });
});

describe('usage()', () => {
  it('counts records and approximate bytes per collection', async () => {
    const s = await createStore({ name: 'test-store', userId, schemaVersion: 1, collections: ['notes', 'tasks'] });
    expect(await s.usage()).toEqual({ bytes: 0, records: 0, byCollection: {} });
    await s.put('notes', { id: 'n1', body: BIG });
    await s.put('notes', { id: 'n2', body: 'short' });
    await s.put('tasks', { id: 't1', body: BIG });

    const u = await s.usage();
    expect(u.records).toBe(3);
    expect(u.byCollection.notes.records).toBe(2);
    expect(u.byCollection.tasks.records).toBe(1);
    expect(u.bytes).toBe(u.byCollection.notes.bytes + u.byCollection.tasks.bytes);
    // Each record is at least its 1000-char payload after AES-GCM sealing plus overhead.
    expect(u.byCollection.tasks.bytes).toBeGreaterThan(1000);
    s.close();
  });
});

describe('device limit', () => {
  it('defaults to 200 MB and persists the chosen value under the storage key', async () => {
    const { store } = stubStorage({ quota: 10_000 * MB });
    expect(await getDeviceLimitMB()).toBe(200);
    expect(await setDeviceLimitMB(500)).toBe(500);
    expect(store.get('reika.storage.limit.v1')).toBe('500');
    expect(await getDeviceLimitMB()).toBe(500);
  });

  it('rejects values outside 50/100/200/500/1000', async () => {
    stubStorage();
    await expect(setDeviceLimitMB(150)).rejects.toThrow(/must be one of/);
    await expect(setDeviceLimitMB(0)).rejects.toThrow();
  });

  it('clamps the effective limit to the browser quota', async () => {
    stubStorage({ quota: 300 * MB });
    expect(await setDeviceLimitMB(1000)).toBe(300);
    expect(await getDeviceLimitMB()).toBe(300);
  });

  it('falls back to the default when localStorage throws', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    vi.stubGlobal('navigator', {});
    expect(await getDeviceLimitMB()).toBe(200);
    expect(await setDeviceLimitMB(100)).toBe(200);
  });
});

describe('requestPersist', () => {
  it('is not called by the store; only by the app through requestPersist()', async () => {
    const { storage } = stubStorage();
    const s = await createStore({ name: 'test-store', userId, schemaVersion: 1, collections: ['notes'] });
    await s.put('notes', { id: 'a', body: 'b' });
    expect(storage.persist).not.toHaveBeenCalled();
    expect(await requestPersist()).toBe(true);
    expect(storage.persist).toHaveBeenCalledTimes(1);
    s.close();
  });
});
