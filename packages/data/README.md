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
- Sync loop with retry, offline pause and single-flight cycles (`createSync`).
- Wipe on sign-out, expiry and revoke; `wipeAll()` for a global sign-out. Encrypted export for the owner.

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

## Sync

```ts
import { createSync } from '@reika-ds/data';

const sync = createSync(store, {
  push: async (ops) => {                       // ops: OutboxOp[], oldest first
    const res = await api.post('/sync/push', ops);
    return { ackIds: res.acceptedIds, records: res.merged };   // records optional
  },
  pull: async (cursor) => {                    // cursor: string | null (null on the first pull)
    const res = await api.get(`/sync/pull?cursor=${cursor ?? ''}`);
    return { batches: res.batches, cursor: res.nextCursor }; // { coll, records }[] + server cursor
  },
  intervalMs: 60_000,                           // default; cycle interval when healthy
  onState: (s) => console.log(s),               // optional
});

sync.state;                  // { status, lastSyncAt, queued, error? }
const off = sync.subscribe((s) => render(s)); // new snapshot on each change
await sync.syncNow();        // run a cycle now; resolves when it ends
sync.stop();                 // clear timers and listeners
```

- A cycle: `outbox()` → `push` → `ackOutbox` for the ids in `ackIds` (and `rejected`, see below) → restore rejected
  records → `applyRemote` for `records` → `pull(cursor)` (repeated while `hasMore`, see below) → `applyRemote` → store the
  cursor after each page → `markSynced(start time)` only when every pushed op was acked or rejected and the pull reached the end.
  Unacknowledged ops stay queued and are sent again.
- Pull cursor: the server sets it. `pull` gets `null` on the first pull. Return `{ batches, cursor }` and the
  engine stores `cursor` (a string) in the store's meta and passes it to the next pull, also after a restart.
  A bare array of batches is accepted too; then the cursor is the largest `updatedAt` received, as a string
  (unchanged when no records arrive). The device clock is never used for the cursor. `lastSyncAt` is only for
  expiry and the "synced as of" display.
- Cursor reset: the cursor lives in the store's database, so `signOut`, `onRevoked`, `wipe`, `wipeAll` and expiry
  wipes remove it. The next account or device starts from `null`. To force a full pull without wiping, call
  `store.setPullCursor(null)`.
- `status`: `idle`, `syncing`, `offline` (`navigator.onLine` is false; no requests are made) or `error` (`error` holds the message).
- Failures retry with exponential backoff and jitter: the wait for failure n is between half and all of
  `min(5 min, 1 s * 2^(n-1))`. The next success resets the backoff. `online` runs a cycle at once.
- One cycle at a time. `syncNow()` during a cycle queues one more cycle after it and returns the same promise.
- `queued` is refreshed by each cycle and `syncNow()`, not by local writes. Call `syncNow()` after writes that need an update.
- React: `useSync(sync)` from `@reika-ds/react` returns the state and re-renders on change.

### Outbox safety (1.0.4)

- **Remote deletes.** A remote record with `deleted: true` (type `RemoteRecord`) removes the local row when its
  `updatedAt` is >= the local row's `updatedAt`. Otherwise it is skipped. With no local row it is skipped too. No deleted
  marker is ever stored.
- **Pending ops win locally.** A remote record (put or delete) whose `coll` + `id` has an unsent outbox op is not
  written. The count is in `ApplyResult.pending`; those records are also in `skipped`. The local change must not vanish
  before push, and the push response carries the server's state.
- **Rejected pushes.** `push` may return `rejected: [{ id, reason?, record? }]`, where `id` is the outbox op id. A
  rejected op is removed from the outbox and not retried. The local row is then handled as follows, unless the record has
  an unsent op (including one enqueued during the push) or a later accepted op for it in the same batch: in that case the
  row is kept and nothing is restored or discarded.
  - With `record`: the local row is replaced by it, whatever its `updatedAt`. A tombstone `{ id, updatedAt, deleted: true }`
    removes the row. Use a tombstone when the server deleted the record while a local update was pending (typically a
    404 or 410 from the push).
  - Without `record`: the row is kept (default). `onReject({ op, reason })` may return `'discard'` to remove the row, for
    example a create the server refused. It is called before any restore, and a throw keeps the row.
  - `store.discardLocal(coll, id)` removes a row without writing an op. The engine uses it for restores; apps may too.
- **Pull paging.** `pull` may return `hasMore: true` with `{ batches, cursor }`. The engine pulls again, up to
  `maxPullPages` (default 20) per cycle, and stores the cursor after each page. It stops early if the cursor does not move.
  A page budget that runs out, or a cursor that does not move, leaves the device not caught up: `lastSyncAt` is not updated.
- **`lastSyncAt` means "server has everything".** It is set only when every pushed op was resolved and the final pull
  page had no `hasMore`. Expiry depends on it.
- **Tenant scope.** `createStore({ ..., scope })` (non-empty, at most 128 characters, e.g. an org id) gives a separate
  database per (user, scope): `reika-data:<name>:<sha256(userId + NUL + scope)>`. Without `scope` the name is unchanged.
- **Wipe, sign-out, revoke.** `wipe()` deletes immediately, without checking the outbox. `signOut()` refuses while ops
  are unsent unless `{ force: true }`. Use `signOut` for user sign-out, and `wipe` (or `onRevoked`) for revoke and erasure.

### Ordering, batches and clocks (1.0.4)

- **Ordering.** `push` gets the whole outbox in one call, oldest first (enqueue order). For the same `coll` + `id`, a later
  accepted op beats an earlier rejected one: the rejected op's restore is skipped (see above).
- **Batches.** There is no maximum batch size. An app that needs batches can split the ops inside `push` and return the
  results of all of them as one `ackIds` / `rejected` result. Ops that are neither acked nor rejected stay queued and are sent again.
- **Clocks.** `updatedAt` comparisons (last-write-wins for puts, and remote deletes) assume the server stamps `updatedAt`
  in pull and push results. Device clocks are not trusted for sync decisions. A local put stamps `Date.now()` only until
  the server copy replaces it.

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
- Global sign-out (every account in this browser): `wipeAll()` deletes every `reika-data:*` database for this origin and returns `{ deleted: [names] }`. Use it on the app's own sign-out when all local data must go. It uses `indexedDB.databases()`, or the tracked list `localStorage["reika-data:dbs"]` where that is unavailable. Stores open in this tab become unusable. Throws if a database could not be deleted.
- Revoke from the server: call `onRevoked()`. It wipes at once, even with unsent ops, and returns how many
  were discarded so the app can tell the owner.
- Export: `exportEncrypted(passphrase)` is PBKDF2-SHA-256 (210,000 iterations, 16-byte salt) with AES-GCM-256.
  Layout: `"RDX1" | salt | iv | ciphertext`. A wrong passphrase makes `decryptExport` throw.

## Storage lifecycle

1. **Create**: `createStore(...)` opens (or creates) the account's database, generates the key on first use and records the database name in the tracked list.
2. **Sync**: `createSync(store, {...})` flushes the outbox, acks, pulls, merges, stores the server cursor and marks synced. Apps call `syncNow()` when needed.
3. **Expiry**: call `checkExpiry()` on app start and on resume. Fresh data is left alone. An expired store with an empty outbox is wiped. With unsent ops it reports `blocked`, and the app offers `exportEncrypted`.
4. **End**: `signOut()` (blocked while ops are unsent), `onRevoked()` (wipes now), or `wipeAll()` for all accounts. Each deletes the database, which removes the records, the outbox and the key.

After step 4 the store is closed and must not be used.

## Multi-account

- One store per signed-in account. The DB name is `name` + `sha256(userId)`, and each account has its own non-extractable key.
- Switching accounts: open the other account's store and close the current one (`close()`). Nothing is wiped.
- Signing out of one account: call `signOut()` on that account's store only (`wipeAll()` clears every account at once). It is blocked while that account has unsent ops (same guard as expiry); `signOut({ force: true })` wipes anyway.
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
