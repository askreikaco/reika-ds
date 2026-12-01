/** Device-level storage limit, shared by every store on this browser origin. */
export const DEVICE_LIMIT_KEY = 'reika.storage.limit.v1';
export const DEVICE_LIMIT_DEFAULT_MB = 200;
export const DEVICE_LIMIT_CHOICES_MB = [50, 100, 200, 500, 1000] as const;

const MB = 1024 * 1024;

function storedLimitMB(): number {
  try {
    const n = Number(globalThis.localStorage?.getItem(DEVICE_LIMIT_KEY));
    return (DEVICE_LIMIT_CHOICES_MB as readonly number[]).includes(n) ? n : DEVICE_LIMIT_DEFAULT_MB;
  } catch {
    return DEVICE_LIMIT_DEFAULT_MB;
  }
}

/** Origin usage and quota from the Storage API, or nulls where it is unavailable. */
async function estimate(): Promise<{ usage: number | null; quota: number | null }> {
  try {
    const est = await globalThis.navigator?.storage?.estimate?.();
    return {
      usage: typeof est?.usage === 'number' ? est.usage : null,
      quota: typeof est?.quota === 'number' && est.quota > 0 ? est.quota : null,
    };
  } catch {
    return { usage: null, quota: null };
  }
}

/** Effective device limit in bytes: stored choice, clamped to the browser quota. */
export async function deviceState(): Promise<{ usage: number | null; limitBytes: number }> {
  const stored = storedLimitMB() * MB;
  const { usage, quota } = await estimate();
  return { usage, limitBytes: quota === null ? stored : Math.min(stored, quota) };
}

/** Effective device limit in MB (stored choice, clamped to the quota). Default 200. */
export async function getDeviceLimitMB(): Promise<number> {
  return (await deviceState()).limitBytes / MB;
}

/**
 * Stores the device limit. Only 50, 100, 200, 500 or 1000 MB are accepted.
 * Returns the effective limit after clamping to the browser quota.
 */
export async function setDeviceLimitMB(mb: number): Promise<number> {
  if (!(DEVICE_LIMIT_CHOICES_MB as readonly number[]).includes(mb)) {
    throw new Error(`device limit must be one of ${DEVICE_LIMIT_CHOICES_MB.join(', ')} MB`);
  }
  try {
    globalThis.localStorage?.setItem(DEVICE_LIMIT_KEY, String(mb));
  } catch {
    // Storage blocked (private window, cleared site data): the limit falls back to the default.
  }
  return getDeviceLimitMB();
}

/**
 * Asks the browser to make this origin's storage persistent. Call only from the app, e.g. after
 * PWA install or on a trusted device. Never called automatically by the store.
 */
export async function requestPersist(): Promise<boolean> {
  try {
    const storage = globalThis.navigator?.storage;
    if (!storage || typeof storage.persist !== 'function') return false;
    return await storage.persist();
  } catch {
    return false;
  }
}
