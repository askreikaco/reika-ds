import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { useSync, type SyncSnapshot, type SyncSource } from './useSync.js';

function fakeSync(initial: SyncSnapshot) {
  let state = initial;
  const subs = new Set<(s: SyncSnapshot) => void>();
  const source: SyncSource = {
    get state() {
      return state;
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
  return {
    source,
    set(next: SyncSnapshot) {
      state = next;
      for (const fn of subs) fn(state);
    },
    subscribers: () => subs.size,
  };
}

describe('useSync', () => {
  afterEach(() => cleanup());

  it('returns the current state and re-renders on each change', () => {
    const fake = fakeSync({ status: 'idle', lastSyncAt: null, queued: 0 });
    const { result } = renderHook(() => useSync(fake.source));
    expect(result.current.status).toBe('idle');
    act(() => fake.set({ status: 'syncing', lastSyncAt: null, queued: 2 }));
    expect(result.current).toEqual({ status: 'syncing', lastSyncAt: null, queued: 2 });
  });

  it('unsubscribes on unmount', () => {
    const fake = fakeSync({ status: 'idle', lastSyncAt: null, queued: 0 });
    const { unmount } = renderHook(() => useSync(fake.source));
    expect(fake.subscribers()).toBe(1);
    unmount();
    expect(fake.subscribers()).toBe(0);
  });
});
