# @reika-ds/data

Framework-agnostic, encrypted, local-first store for REIKA apps. Browser APIs only
(IndexedDB, Web Crypto). No runtime dependencies.

## What it does

- One IndexedDB database per `name` + hashed `userId`. Object store per collection, plus `outbox` and `meta`.
- A per-user AES-GCM 256-bit key, generated non-extractable and kept as a `CryptoKey` in `meta`.
- Every record value is encrypted with a fresh 12-byte IV. Only `id` and `updatedAt` are stored in clear
  (the outbox also keeps `id` and `ts` in clear).
- Writes made offline are queued in an outbox until the server acknowledges them.
- Server state is merged last-write-wins by `updatedAt`.
- Wipe on sign-out, expiry and revoke. Encrypted export for the owner.

## API

```ts
import { createStore, decryptExport } from '@reika-ds/data';

const store = await createStore({
  name: 'reika-social',        // lowercase; part of the DB name
  userId: user.id,             // hashed before use
  schemaVersion: 1,            // IndexedDB version; bump when collections change
  collections: ['posts', 'drafts'],
});

await store.put('posts', { id: 'p1', text: 'hi' });  // local write + outbox 'put'
await store.get('posts', 'p1');                        // DataRecord | undefined
await store.list('posts');                             // DataRecord[]
await store.delete('posts', 'p1');                     // local delete + outbox 'delete' tombstone

const ops = await store.outbox();                      // OutboxOp[], oldest first
await store.ackOutbox(ops.map((o) => o.id));           // after the server accepted them

await store.applyRemote('posts', serverRecords);       // LWW by updatedAt; outbox untouched
await store.markSynced();                              // call after each successful sync
await store.lastSyncAt();                              // epoch ms | null

await store.checkExpiry({ maxOfflineDays: 14 });       // see "Expiry"
await store.exportEncrypted('passphrase');             // Uint8Array blob
await decryptExport(blob, 'passphrase');               // ExportPayload

await store.wipe();                                    // delete DB and key
await store.onRevoked();                               // { discarded: n }
store.close();                                         // close connection, keep data
```

- `createStore` resolves a `Store`. It is async because IndexedDB opens asynchronously.
- `put` stamps `updatedAt = Date.now()` and returns the stored record. `record.id` is required.
- `OutboxOp` is `{ id, coll, op: 'put' | 'delete', record, ts }`. `id` is the outbox op id (use it for
  `ackOutbox`), not the record id. A delete's `record` is a tombstone `{ id, updatedAt }`.
- `applyRemote` keeps the local copy when its `updatedAt` is greater than or equal to the remote one.
- `updatedAt` on local writes uses the device clock. The server should stamp `updatedAt` on sync to limit clock-skew effects on LWW.
- A store instance is unusable after `wipe`, `onRevoked` or `close`. Create a new one to continue.

## Budgets

Local data is a cache with a size budget, sized for small or old phones.

| Limit | Default | Range | Scope |
| --- | --- | --- | --- |
| Device | 200 MB | 50 MB to 1 GB (50, 100, 200, 500, 1000) | Whole browser origin; stored under `reika.storage.limit.v1`, clamped to `navigator.storage.estimate().quota` |
| Account | 100 MB | any positive | This store (one user's database) |
| Module | 25 MB | any positive | Applies when `budget.module` is set; the cap is the lower of account and module |
| Thumbs | 50 MB | n/a | Apps' own blob cache, outside this package |

- `createStore({ ..., budget: { accountMB, moduleMB, module, onOverBudget } })`. All fields optional.
- `getDeviceLimitMB()` / `setDeviceLimitMB(mb)`: async; `setDeviceLimitMB` rejects values outside the list.
- `usage()` returns `{ bytes, records, byCollection }` from running totals kept in the same transaction as each write. Bytes are approximate: ciphertext length, plus the clear id, plus 96 bytes per record. `recount()` re-derives them by cursor.
- Eviction walks a `lastAccess` index with cursors; it never loads a whole store. Opening an upgraded database recounts once.
- When a write or `applyRemote` pushes the store over its cap, or the origin over the device limit, the store evicts
  least-recently-used records down to 90% of the limit. `get` counts as use.
- Never evicted: records with a pending outbox op, and records pinned with `pin(coll, id)` / `unpin(coll, id)`.
- If still over budget, the write still succeeds. `onOverBudget` receives `{ overBudget: true, unsent, bytes, capBytes }`;
  `applyRemote` returns `overBudget: true` and `unsent` in its result.
- `requestPersist()` asks the browser for persistent storage. The store never calls it; call it from the app, e.g. after PWA install or on a trusted device.
- Local data is a cache. iOS may evict site data after 7 days without use, so the server remains the source of truth.

## Expiry

`checkExpiry({ maxOfflineDays = 14 })` uses `lastSyncAt` (or the creation time if never synced):

| Condition | Result |
| --- | --- |
| Synced within the window | `{ expired: false }` |
| Expired, outbox empty | wipes the store, returns `{ expired: true, wiped: true }` |
| Expired, outbox has n ops | nothing is deleted, returns `{ expired: true, blocked: true, unsent: n }` |

When blocked, the app should warn the owner and offer `exportEncrypted`. The store is not wiped.

## Sign-out and revoke

- Sign-out: call `signOut()`, not `wipe()`. With unsent ops it returns `{ blocked: true, unsent: n }` and deletes nothing. The app then warns the owner and offers `exportEncrypted`. `signOut({ force: true })` wipes anyway and returns `{ wiped: true, discarded: n }`. With an empty outbox it wipes and returns `{ wiped: true, discarded: 0 }`. The database deletion removes the records, the outbox and the key.
- Revoke from the server: call `onRevoked()`. It wipes at once, even with unsent ops, and returns how many
  were discarded so the app can tell the owner.
- Export: `exportEncrypted(passphrase)` is PBKDF2-SHA-256 (210,000 iterations, 16-byte salt) with AES-GCM-256.
  Layout: `"RDX1" | salt | iv | ciphertext`. A wrong passphrase makes `decryptExport` throw.

## Multi-account

- One store per signed-in account. The DB name is `name` + `sha256(userId)`, and each account has its own non-extractable key.
- Switching accounts: open the other account's store and close the current one (`close()`). Nothing is wiped.
- Signing out of one account: call `signOut()` on that account's store only. It is blocked while that account has unsent ops (same guard as expiry); `signOut({ force: true })` wipes anyway.
- Revoke and expiry act on that account's store only.
- Records are never shared between stores, even with the same `name`.

## Threat model (honest limit)

Protects data at rest from other users and other browser profiles, and after sign-out (the key and the
data are deleted together). It does not protect against malware on the device, a browser extension, or
someone using the unlocked, signed-in browser. The key is held by the browser and usable by any script
running on the same origin while the session is open.

Other v0 limits: deletes are not kept as tombstones for merges, so a newer remote update after a local
delete brings the record back. Use one writing tab per store; the read-then-write merge is serialized only
within one store instance.

## Build and test

```sh
npm run build      # tsc -> dist/ (ESM + .d.ts)
npm test           # vitest with fake-indexeddb and Node webcrypto
```
