import { deleteDb } from './idb.js';

/** Every database this package creates starts with this prefix. */
export const DB_PREFIX = 'reika-data:';
/** localStorage key for the tracked database names (fallback when indexedDB.databases() is missing). */
export const DB_LIST_KEY = 'reika-data:dbs';

function readTracked(): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(DB_LIST_KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((n): n is string => typeof n === 'string' && n.startsWith(DB_PREFIX)) : [];
  } catch {
    return [];
  }
}

function writeTracked(names: string[]): void {
  try {
    const unique = [...new Set(names)];
    if (unique.length === 0) globalThis.localStorage?.removeItem(DB_LIST_KEY);
    else globalThis.localStorage?.setItem(DB_LIST_KEY, JSON.stringify(unique));
  } catch {
    // Storage blocked: wipeAll still uses indexedDB.databases() where it exists.
  }
}

/** Records a database name. Called by createStore. */
export function trackDatabase(name: string): void {
  writeTracked([...readTracked(), name]);
}

/** Forgets a database name. Called by wipe(). */
export function untrackDatabase(name: string): void {
  writeTracked(readTracked().filter((n) => n !== name));
}

async function listDatabaseNames(): Promise<string[]> {
  const idb = globalThis.indexedDB;
  if (typeof idb?.databases === 'function') {
    try {
      return (await idb.databases())
        .map((d) => d.name)
        .filter((n): n is string => typeof n === 'string' && n.startsWith(DB_PREFIX));
    } catch {
      // Fall through to the tracked list.
    }
  }
  return readTracked();
}

/**
 * Deletes every `reika-data:*` database for this origin (all accounts, all stores), for a global
 * sign-out. Open stores in this tab are closed by their onversionchange handler and are unusable
 * afterwards. Throws if any database could not be deleted; the ones that were deleted are untracked.
 */
export async function wipeAll(): Promise<{ deleted: string[] }> {
  const names = await listDatabaseNames();
  const deleted: string[] = [];
  const failed: string[] = [];
  for (const name of names) {
    try {
      await deleteDb(name);
      deleted.push(name);
    } catch {
      failed.push(name);
    }
  }
  writeTracked(failed);
  if (failed.length > 0) throw new Error(`wipeAll: ${failed.length} database(s) could not be deleted`);
  return { deleted };
}
