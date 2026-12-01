import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, wipeAll } from '../src/index.js';
import { fakeLocalStorage } from './helpers.js';

const TRACK_KEY = 'reika-data:dbs';

async function reikaNames(): Promise<string[]> {
  return (await indexedDB.databases()).map((d) => d.name ?? '').filter((n) => n.startsWith('reika-data:'));
}

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeLocalStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('wipeAll', () => {
  it('removes every reika-data store for this origin and leaves other databases alone', async () => {
    const a = await createStore({ name: 'reika-social', userId: `u-${crypto.randomUUID()}`, schemaVersion: 1, collections: ['posts'] });
    const b = await createStore({ name: 'reika-crm', userId: `u-${crypto.randomUUID()}`, schemaVersion: 1, collections: ['leads', 'notes'] });
    await a.put('posts', { id: 'p1' });
    await b.put('leads', { id: 'l1' });
    a.close();
    b.close();
    const other = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('not-reika', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('x');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    other.close();
    expect(await reikaNames()).toHaveLength(2);

    const { deleted } = await wipeAll();
    expect(deleted).toHaveLength(2);
    expect(await reikaNames()).toEqual([]);
    expect((await indexedDB.databases()).map((d) => d.name)).toContain('not-reika');
    expect(localStorage.getItem(TRACK_KEY)).toBeNull();
  });

  it('uses the tracked list when indexedDB.databases() is unavailable', async () => {
    const s = await createStore({ name: 'reika-social', userId: `u-${crypto.randomUUID()}`, schemaVersion: 1, collections: ['posts'] });
    s.close();
    const tracked = JSON.parse(localStorage.getItem(TRACK_KEY) ?? '[]') as string[];
    expect(tracked).toHaveLength(1);
    expect(tracked[0]).toMatch(/^reika-data:reika-social:[0-9a-f]{64}$/);

    const original = indexedDB.databases;
    Object.defineProperty(indexedDB, 'databases', { value: undefined, configurable: true, writable: true });
    let deleted: string[];
    try {
      ({ deleted } = await wipeAll());
    } finally {
      Object.defineProperty(indexedDB, 'databases', { value: original, configurable: true, writable: true });
    }
    expect(deleted).toEqual(tracked);
    expect(await reikaNames()).toEqual([]);
    expect(localStorage.getItem(TRACK_KEY)).toBeNull();
  });

  it('tracks a store on create and untracks it on sign-out', async () => {
    const s = await createStore({ name: 'reika-social', userId: `u-${crypto.randomUUID()}`, schemaVersion: 1, collections: ['posts'] });
    expect(JSON.parse(localStorage.getItem(TRACK_KEY) ?? '[]')).toHaveLength(1);
    expect(await s.signOut()).toEqual({ wiped: true, discarded: 0 });
    expect(localStorage.getItem(TRACK_KEY)).toBeNull();
  });

  it('is a no-op when nothing exists', async () => {
    expect(await wipeAll()).toEqual({ deleted: [] });
  });
});
