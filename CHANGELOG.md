# Changelog

## Unreleased (1.0.0)

- New: forms kit in `@reika-ds/react`: `PasswordInput`, `OtpInput` (boxes or single field, paste fills all boxes), `NumberInput` (locale and VND format, `parseLocaleNumber`), `DateInput` (dd/mm/yyyy, native picker, extras slot, auto value with override), `Checkbox`, `Radio`, `RadioGroup` (rows, selectable variant), `SegmentedControl` (role radiogroup), `Combobox` (listbox, keyboard, async `loadOptions`, add-new option), `FileUpload` (drop zone, list, progress, per-file errors), `CopyField`, `FormSection`, `FormActions`, `FieldGrid`.
- New: `Field` `layout="inline"` and a required mark; error text has an icon.
- Test: `Toggle` role=switch covered by a test (existing wrapper, unchanged).
- Styles: `_form-input.scss` mixins; bundle size guard re-baselined (about 31 KB of new component CSS).
- Not in this batch: web/plain-HTML helpers for the interactive controls; `Field` inline layout is not yet side by side.

## 0.5.2: packaging — ESM import extensions, React 19 peer range

- Fix: packaging: `@reika-ds/data` dist imports carry `.js` extensions (Node and browser ESM no longer fail with ERR_MODULE_NOT_FOUND).
- Fix: `@reika-ds/tokens` `main` is `dist/tokens.js` (ESM); it was `tokens.json`, which Node cannot import without an import attribute.
- Fix: `@reika-ds/react` peers `react` and `react-dom` accept `>=18.3.1 <20` (React 19).
- New: `scripts/packaging.test.mjs` packs every package, installs the tarballs with plain npm next to react@19, and imports them.

## 0.5.1

- New: `useSilentUpdate` (`@reika-ds/react`): a waiting service worker activates and the page reloads only at a safe moment (route change, 5 min hidden, 60 s idle), never while `markBusy` keys are set or `canReload` says no. `UpdateToast` is deprecated (kept).
- New: `rds-app-frame` `silent-update` (on by default) with `window.rdsMarkBusy` / `rdsClearBusy`, the same behaviour for plain HTML.
- New: `StatusTag` tone `caution` (low-emphasis warning tint, Carbon tag pattern).
- New: `HelperText` (Carbon helper-text-01) in `@reika-ds/react`.
- New: Carbon wrappers in `@reika-ds/react`: Button, IconButton, Grid, Column, Search, FormLabel, Stack, Tag, InlineNotification, Modal, SkeletonText, TextInput, Select, SelectItem, Tile, Toggle, Accordion, AccordionItem. Mapping table in the README.
- New: token `--rk-font-sans` (IBM Plex Sans stack), in tokens.json, css, scss, json and ts.
- Fix: `StatGrid` no longer starts about 2rem in from the container edge.
- Fix: `Toolbar` on phone (below 42rem): search, then filters, then actions, one row each.
- Fix: `rds-app-frame` nav icons use the icon tokens (secondary, primary when current). Tooltip icon `fill` uses the icon tokens.
- Fix: `rds-app-frame` hides an in-page `[data-rds-page-title]` heading on phone when the bar shows the title.
- New: `rds-app-frame` `theme="light|dark|system"` (default `system`, follows prefers-color-scheme). Header stays g100.
- New: `rds-app-frame` side-nav footer slot (`slot="footer"`), and `AppShell` `sideNavFooter` prop, above the collapse row.
- New: `listItem({ as: 'button' })` for action rows (Sign out), a real button with the row visuals.
- Fix: side-nav links at least 48px tall; bottom-nav count badge sits outside the icon glyph.
- Data: `@reika-ds/data` storage budgets, LRU eviction, pin, usage, running totals (#49).
- Phone header: switcher stays with Back (`phoneSwitcherWithBack`, `phone-switcher-with-back`); title centred on the bar; expanded side-nav icons use the icon tokens.
- All packages move to 0.5.1 together (release tarballs are built as one version set).

## 0.5.0

- New: `@reika-ds/data` 0.5.0. Framework-agnostic encrypted local-first store (IndexedDB per user, AES-GCM-256 at rest, outbox, LWW merge, expiry and revoke wipe, encrypted export). See `packages/data/README.md`.
- All packages move to 0.5.0 together (release tarballs are built as one version set).

## 0.4.2

- Web demo shell renders styled; `reika-ds.min.css` ships Carbon base CSS for plain HTML. React apps must not load it.
- Icon-only 3rem rail, centred header actions, full-height shell background.

## 0.4.1

- Deprecated: web `reika-ds.min.css` missed Carbon base CSS; use 0.4.2 or later.

## 0.4.0

- Breaking: `AppShell` navigation API changes. See the migration section in `README.md`.
