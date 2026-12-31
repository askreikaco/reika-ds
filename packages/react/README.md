# @reika-ds/react

React components on Carbon 1.118. Carbon is a peer dependency: apps load `@carbon/react` and `@reika-ds/styles`.
Every component has a `rds-<name>` class; tokens only, no raw colours or sizes.

## Components

- `StatusTag`: tones `good`, `bad`, `warn`, `info`, `neutral`, `cool`, `caution`. `caution` is a low-emphasis warning
  tint (`--cds-support-warning`) with primary text, the Carbon tag pattern.
- `MEANING_TONE`: the tone for what a status means. Use it in place of picking a colour per page.
- `Amount` and `formatMoney`, `formatMoneyShort`, `formatDay`, `formatDayShort`, `formatDayTime`, `personName`: the only
  way to write amounts, dates and people. Lists use the short forms.
- `HelperText`: Carbon helper-text-01 type for a hint under a field or heading (`id` for `aria-describedby`).
- `StatGrid`: stats in a Carbon grid, one per row on phone (two with `phoneColumns={2}`), flush with the container edge (no outer inset).
- `Toolbar`: the one row above every list: Search, Filter, Add. Filters and sort live in its sheet, the status in `tabs`.
  On phone the row stays at the top while the list scrolls, and Add floats at the bottom right. `add.options` takes
  several things to add. `resultCount` with `total` writes "12 of 143" while search or filters are on.
- `AddButton`: the same Add button for a page without a `Toolbar`. One option opens directly, several open as a list
  (menu on desktop, sheet on phone), none is no button. Pass only what this person may add. An app shell of your own
  needs `--rk-add-h` in its bottom padding on phone, so the last row stays clear of the button.
- `FilterTabs`: one line of tabs that filters the list below (inside `Toolbar` through `tabs`). `Tabs` is for panels.
- `List`: the list around `ListRow`, with its name, spacing and lines. Use it in place of a `ul` of your own.
- `ListRow` `choices`: two equal answers in a row (Approve, Refuse), 44px, side by side on phone.
- `TimeInput`: 24-hour time. Digits are enough ("1830" becomes 18:30); the value is always `HH:MM` or empty.
- `DataGrid`: a table like a sheet, for many columns and rows. Header, first columns (`frozen`) and total row stay in
  place; only visible rows are drawn. A cell with `edit` changes in place (Enter, F2, double click or just typing; Enter
  saves and goes down, Tab to the side, Escape cancels); `onEdit` answers null or the problem. Give it sorted, filtered
  `rows` and a stable `rowId` and `columns`. On phone each row is the `ListRow` from `phoneRow`.
- `DataTable` `total`: a total row; on phone it closes the list. The caller works it out over all rows.
- `IconSquare`: a white icon on a coloured square, for `leading` of a `ListRow` or in a card. One subject keeps one `tone` (1-8).
- `ListRow` `links`: icon links at the right (write, call), beside the row's own link or button.
- `ListRow` `truncate`: the compact row for lists on phone: title, tags and meta, amount and date at the right.
- `UpdateToast`: **deprecated** in 0.5.1, kept for existing apps. Use `useSilentUpdate` (below).
- `Kanban`: columns with header and count; phone scrolls sideways with snap. Per-card `Move to…` menu (keyboard), native
  drag and drop only when `onMove` is set.
- `RatingBars`, `ScoreBadge`, `RatingInput`: 1-5 criteria bars, overall score, and a segmented 1-5 input (44px radios).
- `ImageViewer` (dialog: prev/next, ←/→, Esc, focus trap) and `ImageThumbGrid`.
- `RedactedText` (`Hidden for privacy`, `block` variant) and the 64px pictograms `PasskeyPictogram`,
  `AuthenticatorPictogram`, `EmailCodePictogram`.
- `StateBlock`, `Card`, `Stat`, `ListRow`, `PageHeader`, `AppShell`, `DataTable`, `Sheet`, and the others listed in the
  catalog (`apps/catalog`).

## Promoted HR patterns

- `BarChart`: `orientation="horizontal"` rows, `sort="desc"|"asc"`, `diverging` (bars left and right of the centre), `comparison` (one dashed line on the same scale, vertical). `StackedBarChart`: stacked columns, up to five parts.
- `Toolbar` `download`: icon button in the count line. With `tabs` and nothing else (no search, filter, add, count, columns or active filters) it sits at the end of the tabs line. `add` is the Add button.
- `Stat` for a value with a delta and a lifetime sparkline: `trend={{ dir, text }}` (text carries the value and %), `sparkline={<Sparkline values label />}`, and a link in `sub`. Wrap in `Card` for the card.
- `MonthCountCalendar`: `counts` keyed `YYYY-MM-DD` with `a` and `b` per day, or `mark` for a day of series b without a number (a holiday); controlled or uncontrolled month and selection (today by default).
- `InlineEditGroup` + `InlineEditSection`: `view` is read-only content, children are edit fields; Save and Cancel; one open section per group.
- `CompletionRing`: avatar in a percent ring with an optional `badge`. `CompletionNudge`: bar, next-step links, one action (`linkAs` for router links).
- `PresetChips`: single-select chips with optional icon. Use `SegmentedControl` for two to five short options instead.

## AppShell (phone header)

- `phoneSwitcherWithBack` (default `true`): on phone the switcher stays visible when a Back control is shown, switcher first, then back. `false` hides the switcher.
- The phone `title` is centred on the bar itself (inset 25% each side), so the slots on either side never push it off centre.
- `sideNavFooter`: content above the side nav collapse row (account, sign-out rows).

## Silent updates: `useSilentUpdate`

```tsx
import { useSilentUpdate, markBusy, clearBusy } from '@reika-ds/react';

function App() {
  const { notifyRouteChange } = useSilentUpdate({ canReload: () => outbox.isEmpty() });
  // call notifyRouteChange() in your router on every route change
}
```

A new service worker that is waiting is activated (`SKIP_WAITING`) and the page reloads only at a safe moment:

- a route change (`notifyRouteChange()`),
- the tab visible again after 5 minutes hidden,
- 60 s without pointer or key input.

It never reloads while a form or upload is busy: `markBusy(key)` before the work, `clearBusy(key)` after. `canReload`
(sync or async) is a last check, e.g. the data outbox is empty. Options: `idleMs` (60 000), `hiddenMs` (300 000).
Where service workers are unavailable the hook does nothing.

## Sync status: `useSync`

```tsx
import { useSync } from '@reika-ds/react';

function SyncStatus({ sync }) {               // sync: createSync(...) from @reika-ds/data
  const { status, lastSyncAt, queued, error } = useSync(sync);
  return <span>{status}{queued ? ` (${queued} queued)` : ''}</span>;
}
```

Returns the engine's `state` and re-renders on each change. The type is structural, so this package does not depend on `@reika-ds/data`. The `SyncIndicator` UI is not part of this package yet.

## Carbon to DS mapping

Apps import these instead of `@carbon/react` for the parts below. Each wrapper takes Carbon's props, adds an `rds-`
class and adds no visuals. The shell parts (Header, SideNav, Content) stay on `@carbon/react`.

| Carbon (`@carbon/react`) | `@reika-ds/react` | Notes |
| --- | --- | --- |
| Button | `Button` | Same props. |
| IconButton | `IconButton` | Needs `label`. |
| Grid, Column | `Grid`, `Column` | Same props. |
| Search | `Search` | Needs `labelText`. |
| FormLabel | `FormLabel` | Same props. |
| Stack | `Stack` | Same props. |
| Tag | `Tag` | For plain tags; use `StatusTag` for tones with icon or count. |
| InlineNotification | `InlineNotification` | Same props. |
| Modal | `Modal` | Same props. |
| SkeletonText | `SkeletonText` | Same props. |
| TextInput | `TextInput` | Same props. |
| Select, SelectItem | `Select`, `SelectItem` | Same props. |
| Tile | `Tile` | Same props. |
| Toggle | `Toggle` | Same props. |
| Accordion, AccordionItem | `Accordion`, `AccordionItem` | Same props. |
| (none) | `HelperText` | Carbon helper-text-01 type. |
| (none) | `PersonHeader` | Person title block with avatar, meta, tags and actions. Not a Carbon component. |
| (none) | `ListPage` | Page header, toolbar, and loading, error and empty states around a list. Not a Carbon component. |
| (none) | `DetailPage` | Header, line tabs and an aside card; `layout` `'aside'` (default) or `'stacked'`. Not a Carbon component. |

Not wrapped yet (apps may keep importing Carbon): Dropdown, Checkbox, TextArea, RadioButton, Table family, Tabs family,
Breadcrumb, Pagination, Toggletip, and the shell parts.

## Tests

`npm test` in this package (Vitest + Testing Library, jsdom). Wrappers: `src/Wrappers/Wrappers.test.tsx`.
