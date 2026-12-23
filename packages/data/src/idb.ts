export const OUTBOX = 'outbox';
export const META = 'meta';
export const colStore = (coll: string): string => `col:${coll}`;

export function reqP<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Settles with the transaction. A request error the caller handled (preventDefault) still bubbles to the transaction as
 * an error event, so only an abort counts as a failure: every unhandled error ends in one. */
export function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
  });
}

export function openDb(name: string, version: number, collections: string[]): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const c of collections) {
        const os = db.objectStoreNames.contains(colStore(c))
          ? req.transaction!.objectStore(colStore(c))
          : db.createObjectStore(colStore(c));
        // lastAccess index for LRU eviction; added by migration to existing stores.
        if (!os.indexNames.contains('la')) os.createIndex('la', 'la');
      }
      if (!db.objectStoreNames.contains(OUTBOX)) {
        const outbox = db.createObjectStore(OUTBOX, { autoIncrement: true });
        outbox.createIndex('id', 'id', { unique: true });
      }
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function deleteDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
