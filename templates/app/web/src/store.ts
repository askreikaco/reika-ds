import { createStore } from '@reika-ds/data';

// Encrypted, local-first store (@reika-ds/data). Open it once the user id is known; the page works without it.
// Bump schemaVersion whenever the collection list changes.
export function openItemsStore(userId: string) {
  return createStore({ name: 'app', userId, schemaVersion: 1, collections: ['items'] });
}
