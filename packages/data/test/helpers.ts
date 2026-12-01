import { vi } from 'vitest';

// Captured before any test installs fake timers, so these waits always run in real time.
const realSetTimeout = globalThis.setTimeout;
const realNow = (): number => performance.now();

/** Lets pending work finish: IndexedDB callbacks and WebCrypto decryption run in real time. */
export async function settle(ms = 25): Promise<void> {
  await new Promise<void>((r) => realSetTimeout(r, ms));
}

/** Polls (real time) until `cond` holds, failing after `ms`. */
export async function waitFor(cond: () => boolean, ms = 3000): Promise<void> {
  const end = realNow() + ms;
  while (!cond()) {
    if (realNow() > end) throw new Error('waitFor: condition not met');
    await settle(2);
  }
}

export function fakeLocalStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  } as Storage;
}

/** Makes `addEventListener` and `removeEventListener` globals backed by one EventTarget, and returns it. */
export function stubWindowEvents(): EventTarget {
  const bus = new EventTarget();
  vi.stubGlobal('addEventListener', (t: string, f: EventListenerOrEventListenerObject) => bus.addEventListener(t, f));
  vi.stubGlobal('removeEventListener', (t: string, f: EventListenerOrEventListenerObject) =>
    bus.removeEventListener(t, f),
  );
  return bus;
}
