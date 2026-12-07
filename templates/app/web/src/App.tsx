import { useEffect, useState } from 'react';
import { AppShell, PageHeader, StateBlock, ListRow } from '@reika-ds/react';
import '@reika-ds/styles/dist/reika-ds.css';

// Only @reika-ds components and tokens for UI. No raw colours, no new !important, no ID selectors.

interface Item {
  id: string;
  name: string;
  createdAt: string;
}

type Load = { state: 'loading' } | { state: 'ready'; items: Item[] } | { state: 'error' };

// The API is same-origin behind nginx (/v1/*). Auth is handled by the platform session, never a token in the page.
async function fetchItems(): Promise<Item[]> {
  const res = await fetch('/v1/items', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`items ${res.status}`);
  return ((await res.json()) as { items: Item[] }).items;
}

export function App() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    let alive = true;
    fetchItems()
      .then((items) => alive && setLoad({ state: 'ready', items }))
      .catch(() => alive && setLoad({ state: 'error' }));
    return () => {
      alive = false;
    };
  }, []);

  // useSilentUpdate placeholder (@reika-ds/react 0.5.1): when it ships, wire it here so a new
  // build refreshes in the background instead of prompting the user.

  const nav = { groups: [{ id: 'main', items: [{ id: 'items', label: 'Items', href: '/' }] }] };

  return (
    <AppShell appName="App" nav={nav} currentId="items" title="Items">
      <PageHeader title="Items" />
      {load.state === 'loading' && <StateBlock kind="loading" message="Loading items" />}
      {load.state === 'error' && <StateBlock kind="error" message="Could not load items." />}
      {load.state === 'ready' && load.items.length === 0 && <StateBlock kind="empty" title="No items yet" />}
      {load.state === 'ready' &&
        load.items.map((item) => <ListRow key={item.id} title={item.name} />)}
    </AppShell>
  );
}
