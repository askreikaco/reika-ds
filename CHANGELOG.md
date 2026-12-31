# Changelog

## Unreleased

## 1.14.0

- Added (React and styles, `MonthCountCalendar`): `mark` on a day draws the frame of series b without a number, for a day with nothing to count, such as a holiday.

## 1.13.0

- Added (React and styles): `IconSquare`, a white icon on a coloured square in front of a row or in a card: `icon`, `tone` 1-8 (the tile tokens), `size` md or sm.

## 1.12.0

- Changed (React and styles, `OtpInput`): the boxes are one real field, so a long press on a phone offers Paste, and a code the phone offers fills all boxes (before, only its last digit was taken). A pasted "123 456" or "Your code is 123-456" becomes six digits. Tests find one text field, named by `label`; `labels.digit` is no longer used.

## 1.11.0

- Changed (React): full amounts have commas in every language: `formatMoney`, `Amount`, `MoneyStat` and the vnd `NumberInput` write "872,812,345 ₫". `NumCell` and the tables of the charts have commas too.
- Changed (React): `formatMoneyShort` and `Amount short` use only M and B, without ₫: "44.5B", "872.8M", "0.95M"; below 10,000 the number itself.
- Added (React): `formatMoney`, `formatMoneyShort` and `Amount` take another currency; `parseMoney` reads "872,812,345", "872.812.345" and "872812345" as the same amount and refuses unclear text.
- Changed (React, `NumberInput` vnd): reads amounts with `parseMoney`, so "1.5" is refused instead of read as 15. The commas follow every key. Several pasted lines are refused.

## 1.10.0

- Added (React, `DateInput` and `NumberInput`): `onInvalid`, called with true while the field holds text it cannot use, so that a form can keep Save off. A new value from outside also clears the message of `NumberInput`.

## 1.9.1

- Changed (React and styles, `Toolbar`): when the download icon would be alone under the tabs, it sits at the right end of the tabs line, on phone and desktop. No API change.

## 1.9.0

- Added (React and styles): `DataGrid`, a table like a sheet: many columns, fixed header, fixed first columns and total row, cells that change in place, only visible rows drawn. Rows of a list on phone.

## 1.8.0

- Changed (React and styles, `Toolbar`): the active filters and the count share one line, and "Clear filters" shows from two filters up. Less space around it on phone, so the first row of a list starts higher.
- Added (React and styles, `ListRow`): `links`, small icon links (write, call) beside the row's own link or button.
- Fixed (styles, `Sheet`): a sheet without buttons keeps space above the bottom edge of the phone.

## 1.7.0

- Added (React and styles): `List`, the list around `ListRow`: name, spacing, lines between rows.
- Added (React and styles, `ListRow`): `choices`, two equal answers in a row (Approve, Refuse).
- Added (React and styles): `TimeInput`, a 24-hour time field.
- Added (React and styles, `StatGrid`, `StatGroup`): `phoneColumns`, two figures per row on phone.
- Added (React and styles, `DataTable`): `total`, a total row on desktop and at the end of the list on phone.
- Fixed (styles, `InlineNotification`): as wide as the page on phone (was fixed at 288px).
- Fixed (styles, `MonthCountCalendar`): the second count reads in dark; it is an outline now.
- Fixed (React and styles, `BarChart`, `StackedBarChart`): each label stands under its own bar.
- Fixed (styles, `ChartCard`): text of a chart without its own colour reads in dark.

## 1.6.0

- Fixed (React and web, `AppShell`): a menu badge of 0 is not shown, in the side menu and in the bottom bar.
- Fixed (styles, `AppShell`): space between the app icon and the app name on desktop.
- Added (tokens): `icon-float` (32px), the plus in the floating Add button.
- Added (React and styles): `AddButton`, the one Add button of a page. Phone: it floats at the bottom right (56px), above the bottom bar, and hides while the list scrolls down, a dialog is open or a person types. Several things to add open as a list: a menu on desktop, a sheet on phone.
- Changed (React and styles, `Toolbar`): on phone Add floats and the row is Search and Filter. `add.options` takes several things to add; an empty list shows no button.
- Added (React, `Toolbar`): `total`. With `resultCount` it writes "12 of 143" under the tabs while search or filters are on.
- Added (React and styles, `Menu`): `icon` per item and `align="end"`.
- Changed (React): dates read "Fri 25 Dec" in lists, "25 Dec 2026" and "25 Dec 2026 09:05" elsewhere (were "25/12", "25/12/2026").
- Changed (styles): `--rk-add-h` holds the room for the floating Add button; the toast sits above it and `AppShell` ends its content above it. Pages with their own phone layout add it to their bottom padding.

## 1.5.1

- Changed (styles and web): the icon in every 48px icon-only button is 24px, in the app bar too (was 20px, in the `Toolbar` row 16px). The phone tab bar stays 20px. In the `Toolbar` row the icons beside "Filter" and "Add" are 20px.
- Added (tokens): `icon-alone` (24px) and `icon-beside` (20px).

## 1.5.0

- Added (React, `ListPage`): `hideTitleOnPhone`, for apps that show the page name in the app bar.
- Added (React, `Toolbar`): `search.shortcut: false` switches the `/` key off.
- Changed (styles, `ListPage`): on desktop the text of list rows lines up with the search field and the Add button.
- Added (React): one set of formats: `formatMoney`, `formatMoneyShort`, `formatDay`, `formatDayShort`, `formatDayTime`, `personName`. VND, Vietnam time.
- Added (React and styles): `Amount`: full or short, optional plus sign, a dash or your text when the amount is not known.
- Added (React, `StatusTag`): `MEANING_TONE`, one colour per meaning (draft, waiting, active, done, soon, late, failed, stopped).

## 1.4.0

- Added (React and styles, `Toolbar`): `add` (the one Add button), `tabs` (one line of tabs under the row), `resultCount` ("Show 12" in the sheet). `/` moves to the search field.
- Changed (React and styles, `Toolbar`): one row everywhere: Search, Filter, Add. Filters and sort open in one sheet on every size (on desktop they were inline), with Clear and "Show N". The button reads "Filter" (was "Filters"). On phone Filter and Add are icons, the row never wraps and stays at the top while the list scrolls. Columns and download sit in the count line. Active filter chips have an x.
- Deprecated (React, `Toolbar`): `quick`, `onQuick` (use `tabs` or `filters`) and `actions` (use `add`).
- Added (React and styles): `FilterTabs`, one line of tabs that filters the list below and scrolls sideways.
- Added (React and styles, `ListRow`): `truncate` (two lines at most, the amount stays beside the text on a phone), `tags` (before `meta`) and `endMeta` (second line at the right).
- Changed (styles, `ListPage`): less space between the parts on phone.
- Fixed (React, `Sheet`): the dialog is named by its title, so a screen reader says which sheet opened.
- Fixed (React, `Sheet`): a sheet that is mounted already open gives focus back to the element that opened it. It used to give it to its own title.
- Fixed (React, `Sheet`): one Escape closes the sheet when the Close button has focus. The first one used to close only the tooltip.
- Fixed (styles, `Sheet`): the bottom and panel placements, and a modal on phone, keep clear of the status bar and the home indicator. Pages without `viewport-fit=cover` look the same.

## 1.3.0

- Added (React and styles): `FieldGrid` `phoneColumns` prop: 1 (default) or 2 columns on phone, for short read-only values.
- Changed (React, `Sheet`): focus starts on the first field that can be used, or on the title when there is none or when the first field is a date (Carbon opens the calendar on focus). It used to start on the Close button. A `data-modal-primary-focus` mark in the children or the footer wins. Check sheets whose first field is hidden, a file upload, or marked by hand.
- Changed (styles, `Toolbar`): chips take only the font family from the page, so g and y are no longer cut. Their text now has the Carbon Tag size (12px); on a page with 16px text the chips look smaller than before.
- Changed (React and styles, `Toolbar`): on phone the quick chips stay on one row that scrolls sideways, and the Filter button and `actions` share one row.
- Fixed (styles, `Sheet`): a long body no longer squeezes the title; the handle sits above the title.
- Fixed (styles, `DataTable`): the header of a numeric column is aligned to the end, like its figures.
- Fixed (styles, `ChoiceControl`): the frame of a wrapping switch grows with its buttons, so there is no second line.
- Fixed (styles, `Card`): a header button is centred with the title; no extra space under the last list row of a flush card.
- Fixed (@reika-ds/data): opening the same store in several tabs at once no longer fails. A request error that was handled does not fail the transaction; only an abort does.

## 1.2.1

- Added (HR, React and styles): `Sparkline` `fill` prop. `fill` spans the full width of its container (height unchanged). Default unchanged (4rem).
- Added (HR, React and styles): `CompletionRing` `badgeTone` prop: `error` (default), `info`, `neutral` or `success`. Default unchanged.
- Added (HR, React and styles): `CompletionNudge` `compact` prop: one line, "<title> <percent>% complete" and the action as an inline link. Steps are not shown in compact. Default unchanged.
- Note: requested by HR adoption in reika-app; defaults unchanged.

## 1.2.0

- New (HR, React): `Toolbar` `download` prop: an icon button after the filter button (CSV of the visible rows). Extends the existing Toolbar; `actions` still holds Add.
- New (HR, React): `BarChart` options `orientation` ("horizontal" rows), `sort` ("desc" | "asc"), `diverging` (horizontal, bars left and right of a centre line) and `comparison` (one dashed line on the same scale, vertical). Defaults unchanged.
- New (HR, React): `StackedBarChart` (stacked columns, up to five parts, legend and data table).
- New (HR, React): `MonthCountCalendar` (month grid, count badges for two series, selected day, today by default, prev/next).
- New (HR, React): `InlineEditGroup` + `InlineEditSection` (title, pencil button, Cancel/Save; one section open at a time).
- New (HR, React): `CompletionRing` (avatar in a percent ring with an optional badge) and `CompletionNudge` (progress bar, next-step links, one action).
- New (HR, React): `PresetChips` (single-select chip group with optional leading icon; more than five options, unlike SegmentedControl).
- Docs: stat with a delta and a lifetime sparkline is `Stat` (`trend`, `sparkline`, `sub` for a link); no new component.
- Icons: `logo--linkedin` was already in the curated set (manifest); no change.

## 1.1.0

- New (React and styles): `PersonHeader` (name, avatar or initials, meta line, status tags, actions, optional back link). Phone: actions are a full-width row below.
- New (React and styles): `ListPage` (PageHeader with `count` and `countLabel`, Toolbar, body or StateBlock for loading, error and empty; `fullBleedPhone` lets the list run edge to edge on phone).
- New (React and styles): `DetailPage` (PersonHeader-style header, line `tabs`, side card `aside`). `layout` is `'aside'` by default (two columns from lg, aside sticky; aside above the content on phone) or `'stacked'` (one column, aside above the content). The stacked and phone order gets a `$spacing-05` gap between the aside card and the tab content.
- Changed: CSS bundle baseline rises by about 3.7 KB for the three new parts (owner-approved 2026-12-08). Consumers that pin the bundle size see the new size after upgrading.

## 1.0.5

- Added (React and web): `purple` StatusTag tone. React `tone="purple"` uses the Carbon Tag type `purple`; web `tag({ tone: 'purple' })` uses `.rds-tag--purple` with the Carbon `--cds-tag-color-purple` token.
- Fixed (React, ListRow, styles): the row start inset is one value, 1rem (`$spacing-05`), from Carbon's contained-list content padding. It was doubled to 2rem on phone (the row and the content both added 1rem), so titles started at 32px. Titles now start at 16px in every variant, and the group header aligns with them. Consumers can drop page overrides of `.rds-list-row` padding that existed to undo the double inset.
- Note: release assets include `reika-ds-react-<v>.tgz`. Its `@reika-ds/styles` dependency is rewritten to the matching release-asset URL by design, so the tarball installs without a registry.

## 1.0.4

- New (WORKFORCE, @reika-ds/data): remote records may carry `deleted: true`; applyRemote removes the local row when the delete is newer or equal, and skips it otherwise.
- Fix (WORKFORCE, @reika-ds/data): unsent local ops win; remote puts and deletes for an id with a pending op are skipped and counted in `ApplyResult.pending`.
- New (WORKFORCE, @reika-ds/data): push may return `rejected` per op. A rejected op with `record` restores the server state, and a tombstone (`deleted: true`) removes the row. Without `record` the local row is kept by default; `onReject` may return `'discard'` to remove it. `SyncOptions.onReject` is called before any restore; `Store.discardLocal(coll, id)` added.
- New (WORKFORCE, @reika-ds/data): pull `hasMore` with `SyncOptions.maxPullPages` (default 20) pages per cycle, cursor stored per page.
- Fix (WORKFORCE, @reika-ds/data): `lastSyncAt` is set only when every pushed op resolved and the pull reached the end.
- New (WORKFORCE, @reika-ds/data): `scope` option on `createStore` gives a separate database per tenant; without it the database name is unchanged.
- Docs (WORKFORCE, @reika-ds/data): README documents the above, ordering and batches (one push call, no size limit), server-stamped `updatedAt`, and when to use `wipe` versus `signOut`.
- Fix (WORKFORCE, a11y): plain-HTML fileUpload picker is keyboard and screen-reader reachable (input visually hidden, focus ring on the browse label).
- Fix (SUPPLIERS, ListRow, React and styles): an empty leading slot takes no space and no row gap, so a row without an icon starts its title at the row padding. The 44px touch target is unchanged.

## 1.0.3 — 2026-12-02

Patch: fix and additive only. No API removals. All packages ship at 1.0.3.

- New (WORKFORCE, plain HTML and React FileUpload): `fileUpload({ multiple: false })` and `<FileUpload multiple={false}>` are single mode: a new choice replaces the file (React: `onRemove` for each item, then `onAdd` with the new file).
- New (WORKFORCE): each chosen file has a Remove button labelled `Remove <name>` (web: enhanced by JS; without JS the native input stays usable, and choosing again replaces the selection). Web `fileUploadController(wrap)` gives `setProgress(file, pct)` and `setResult(file, ok, msg)` on the `role="status"` line; React shows the same live line from `items` (progress, uploaded, or failed with its error).
- Fix (rating, web and React): `RatingBars` shows the value to one decimal (4.5 shows "4.5", not "5"; 4 shows "4.0"). The bar fill still steps to whole values.
- Fix (web): the fileUpload helper text is in the drop zone once (it was repeated below the list), and its `aria-describedby` points at it.
- Fix (WORKFORCE, no JS): `<rds-app-frame>` shows its plain direct-child `<nav>` links as one row above the content before the element is defined (JS off, or the script not yet run); `header-end` and `footer` slots show in the flow. Once defined, the element removes that nav and draws its own. Pattern in `packages/web/README.md`.
- Fix (HUB, phone tabs): the count badge on a phone tab bar starts at the icon's end edge (web and React AppShell), so it sits outside the glyph's central 60% box and clear of the label.
- Fix (WORKFORCE, phone): `.rds-form-actions` sticks above the phone bottom nav: `bottom` is `--rk-bottom-nav-h` (the bar height plus the safe area) when a bar is shown, else the safe area. The bar variable is set only while a visible bar exists (`:root:has(.rds-app-shell__tabbar:not([hidden]), rds-bottom-nav)`).
- New (tests): browser checks with `playwright-core` (Chrome, skipped without it): upload replace, remove and status at 390; no-JS frame with JS off and with the script blocked, and the WORKFORCE skeleton (footer form and nav visible, nav removed on upgrade); badge measured against the glyph's central box and the label (web and React); formActions above the bottom nav at several scroll positions. Unit tests for the upload markup, controller and React single mode.
- Changed: the `reika-ds.css` size guard is re-baselined for 1.0.3 (the upload progress and status rules, the badge and form-actions offsets).

## 1.0.2 — 2026-12-02

Patch: fix-only. No API changes. All packages ship at 1.0.2.

- Fix (HUB): status pills in the shell header-end slot are centred in the 48px header (were top-aligned at 390 and 1440). The base tag rule (`.rds-tag`, web.css) and the styles base rules (`.rds-status-tag`, `.rds-badge-anchor`) no longer set `align-self`, which beat the header's centring rule. They use `inline-size: fit-content` instead, so a tag does not stretch in a column flex parent.
- Fix (GIAPHA, phone): the toast region sits above the phone bottom tab bar and the home-indicator safe area, in web `toast()` and React `ToastProvider` (same `.rds-toast-region` rules). The offset rule is in the full bundle only (`_bottom-bar.scss`, it needs `:root`), so `dist/reika-ds.components.css` stays free of `:root`.
- New (tests): browser checks with `playwright-core` (exact pin) on Chrome, skipped when no Chrome is found (`REIKA_CHROME` sets the path): header-end pill centred within 1px at 390 and 1440, toast above the tab bar at 390, tags keep their width in a column.
- Changed: the web shell demo's header-end pill is `.rds-tag` (it was a Carbon tag).
- Fix (HUB, phone): the header no longer overlaps. The phone title is a shrinking middle item (was absolutely centred and could sit under a wide end slot), ellipsised; the header-end slot takes at most half the bar on phone, and its pill labels ellipsise (pill text in its own span; give each pill a `title`). The React AppShell uses the same classes.
- New (WORKFORCE): `.rds-link--standalone` (web.css and styles) for a link on its own line or row: inline-flex, centred, 44px minimum hit area, no visual change. Plain `.rds-link` is unchanged. There is no link helper in web or React, so no option or prop was added.
- Fix (WORKFORCE): the listItem select checkbox (web `listItem({ select })`) and the React `ListRow` checkbox take `name`, `value` and `checked` (and `disabled`), so a bulk form posts `name=value` without JS (React: `selectName`, `selectValue`).

## 1.0.1 — 2026-12-02

Patch: additive and fix-only. No API removals, no breaking changes. All packages ship at 1.0.1.

- Fix (HUB, plain HTML): `web.css` now contains `web-container.css` (folded in at build, so the DataTable phone cards, stat grid and card grid breakpoints cannot be missed). The documented load order is in `packages/web/README.md` ("Plain HTML: load order"): `tokens.css`, `reika-ds.min.css`, `web.css`, `fonts/fonts.css`. `dist/display-demo.html` loads exactly those files.
- Fix (HUB): the toggle switch is a pill (`--rk-radius-pill` on track and thumb only; documented in the tokens README as the one exception to radius 0). The state text (On/Off) is visible in DataTable cells and SettingsGroup rows, web and React.
- New (HUB): `menuItems` and the React `Menu` take `type: 'radio' | 'checkbox'` with `checked`: role `menuitemradio` / `menuitemcheckbox`, `aria-checked`, and a check mark (kept in place when unchecked).
- New (HUB): DataTable cells accept `{ text, title?, href? }` (text escaped). A `truncate` column option gives one line, an ellipsis and a title attribute (web and React).
- Fix (HUB): the header-end slot is a flex row at topbar height, so status pills centre in the header.
- Fix (SSO): the brand primary button uses `--rk-brand-green-hover` and `--rk-brand-green-active` on hover and active (web and styles). `--rk-brand-teal` (about 3.5:1 with white) is no longer behind white text. The contrast test asserts rest, hover and active.
- Fix (ERP): `tokens.literal.json` exports `cds-field-01` and `cds-field-02` in both themes; `rk-shadow` and `rk-shadow-pop` are exported as literals and asserted in the export test.
- Fix (release): `assets` is in the release tarball set (`@reika-ds/assets` ships as `reika-ds-assets-1.0.1.tgz`).
- Fix (ChoiceControl): up to 4 options wrap their labels to two lines; more than 4 scroll sideways with snap.
- Fix (LabelValue): the dense variant has a gap (`--rk-sp-02`) between label and value.
- Fix (catalog): UpdateToast demo sits in the toast region; its colours use the inverse pair (readable in dark). The catalog applies the Carbon theme class to `body`, has a favicon (the REIKA logo), and the code blocks scroll.
- New (catalog): Buttons page (React), and `web-buttons.html` (plain HTML): every kind and size, brand, wide, loading, and icon-only with a count badge.
- Fix (ListRow): selection is the checkbox's checked state; the row carries no `aria-selected` (valid only in a listbox, grid or tree). Documented and tested.
- Changed: `@reika-ds/web` `dist/` adds `web-buttons.html`.
- Fix (WORKFORCE, strict CSP): `@reika-ds/web` emits no `style=` attribute. `meter()` is a native `<progress class="rds-progress__bar">` with the count and percent text always visible (`showCount: false` hides it); `segmentBar()` is an SVG with `x` and `width` attributes; `statGrid()` and `cardGrid()` use `rds-stat-grid--cols-N` and `rds-card-grid--cols-N` / `--md-M` classes; `avatar()` takes one of six fixed colour classes (`rds-avatar--c1`..`c6`) by a hash of the name. React keeps its CSS custom properties, set through CSSOM (allowed under CSP). `web-csp.html` is a demo served with `default-src 'self'; style-src 'self'`; the test `no-inline-style.test.js` renders every helper and asserts no `style=`.
- Fix (web): `.rds-card-grid` is a block box, so the inner grid takes the full width.
- Fix (tags): removable and toggle tags are 24px visually (md), with a 16px remove glyph; the 44px touch target is a centred `::before` on the remove control and the toggle chip, not padding or min-height. The small tag uses spacing-token padding. The React dismissible close control has the same 44px target.
- Fix (React toggle): the On/Off state text is visible in DataTable cells and SettingsGroup rows; the top label is visually hidden there (the column header or row title is the visible label; the label stays in the DOM).
- Fix (badge): `.rds-badge-anchor` is sized to its button, so the count sits on the button's corner, not at the cell edge.
- Fix (toast): the UpdateToast Dismiss button uses the inverse text colour on the inverse surface.
- Changed: the `reika-ds.css` size guard is re-baselined to 220607 bytes (from 217971) for the 1.0.1 rules.

## 1.0.0 — 2026-12-02

First stable release. The DS API is frozen from 1.0.0 onward.

- Frozen API: all six `@reika-ds/*` packages ship at 1.0.0.
- Batches: tokens, forms, data display, shell parts 1 and 2, data sync, extras, and the badge fix.
- Breaking notes: `dist/tokens.json` is unchanged. `danger` follows Carbon (red solid fill). `UpdateToast` is deprecated; use `useToast()`.

- New: shell part 2 in `@reika-ds/react`: `Popover` (anchored panel, closes on outside click and Escape, flips at the viewport edge), `Menu` (arrows, Home and End, Escape returns focus, Tab closes), `Tooltip` (hover and focus, Escape hides, `aria-describedby`), `SkipLink`, `PublicFrame` and `AuthCard` (g100 top bar with the wordmark slot, card at the content width), `RecordHeader` (back link, title, tags, external link in a new tab, actions), `LanguageSelect` (vi, en, 简体中文, 日本語, 한국어), `SyncIndicator` (structural state `{ status, lastSyncAt, queued, error }`), `OutboxBanner`, `MaskedValue` (reveal only when `canReveal`), `LockedState`.
- New: `StateBlock` kinds `success`, `expired`, `redirecting` (React).
- Changed: `Toolbar` count badge on the phone Filter button (`filterCount`), active filter chips (`activeFilters`, each removable) and `onClearFilters`.
- Changed: `ThemeChoice` is three 44px segments (radio inputs, arrow keys native) and applies the theme (`data-theme` on `<html>`, the Carbon theme class; `apply={false}` to opt out).
- New: plain-HTML shell part 2 in `@reika-ds/web`: `tooltip`, `popover`, `pageHeader`, `recordHeader`, `skipLink`, `publicFrame`, `authCard`, `themeChoice`, `languageSelect`, `stateBlock` (success, error, expired, redirecting, empty), `lockedState`, `syncIndicator` and `syncText`, `outboxBanner`, `maskedValue`; `tooltipController`, `themeController`, `revealController`, `toolbarController` (controls.js), `applyTheme`.
- Changed: `sheet()` takes `placement: 'panel'` (right panel from md, full screen on phone, fluid), `size: 'sm'`, `halves: true` (two-button footer), `submit: true` (error slot). `sheetController` takes `onSubmit`: a `[data-rds-submit]` handler that returns false or throws keeps the sheet open; a thrown message shows in the error slot.
- Changed: `toolbar()` takes `filters` (inline on md and up, in a sheet behind a Filter button below 42rem through `toolbarController`), `filterCount`, `chips` and `clear`.
- Changed: `menuController` keys: Home and End in menus; Tab closes a menu. `switcher` rows without an icon show the app's first letter on a tile.
- New: `rds-app-frame` follows `themeController` (its `theme` attribute). `<rds-side-nav>` and `<rds-bottom-nav>` show server-rendered links before they are defined (`:not(:defined)`, web.css).
- New: icons `locked`, `cloud-offline`, `renew`, `arrow-left`, `launch`, `error-filled`, `checkmark-filled`, `time` (Carbon 32px shapes, copied from `@carbon/icons`).
- New: `@reika-ds/styles` partials `popover` (Popover, Menu, Tooltip, `.rds-ibtn`), `public-frame` (skip link, `.rds-link`, `.rds-vh`, `.rds-logo`), `status-extras` (theme choice, language select, sync, outbox, masked, locked); `rk-public-*` classes in `_utilities.scss` (publicFrame); record header and switcher tile in the shell SCSS.
- Changed: `@reika-ds/styles` size guard re-baselined for the shell part 2 CSS (about 14 KB).
- Demo: `dist/web-shell2.html` (every web piece, with `brand/reika-logo-*.png`) and `dist/web-shell2-nojs.html` (no script). Catalog: Menu and tooltip, RecordHeader and toolbar filters, PublicFrame, theme and language, States and sync.
- Fix: the React catalog loads `@reika-ds/tokens` `tokens.css` (the `--rk-*` custom properties were missing there).

- New: extras in `@reika-ds/react`: `Kanban` (columns with count, phone snap scroll, per-card Move to menu, optional native drag and drop), `RatingBars`, `ScoreBadge`, `RatingInput` (segmented 1-5 radiogroup, 44px), `ImageViewer` (dialog gallery: prev/next, ←/→, counter, caption, Esc, focus trap) and `ImageThumbGrid`, `RedactedText` (block variant), `PasskeyPictogram`, `AuthenticatorPictogram`, `EmailCodePictogram` (64px, token colours).
- New: extras in `@reika-ds/web`: `kanban`, `ratingBars`, `scoreBadge`, `ratingInput`, `redactedText`, `thumbGrid`, `pictogram(name)`; the move menu is a `<details>` (no JS). `web-extras.html` demo.
- New: 45 Carbon icons in `@reika-ds/web` `icon()` (Carbon 32px paths from `@carbon/icons`; the set is now 77). Full list in `packages/web/README.md`.
- Styles: `_kanban`, `_rating`, `_image-viewer`, `_redacted-text`, `_pictogram`, `_visually-hidden` partials; bundle size guard re-baselined (about 11.8 KB).
- Not in this release: QR code (`QRBlock`). No verified encoder yet; it is skipped rather than shipped unverified.
- Fix: `--rk-auth-w` (27.5rem, 440px) token in `@reika-ds/tokens`; `AuthCard` and `authCard()` cap at it (16px gutters on phone).
- Fix: selected segments (`ThemeChoice`, `SegmentedControl`, `RatingInput`) fill with `--cds-button-primary` (dark 3.35:1 before, 5.00:1 now with white text); contrast test covers both themes.
- Fix: the sign-in button inside `PublicFrame` uses the brand modifier (`Button brand`, `button(label, { brand: true })`).
- Docs: `packages/web/README.md` lists the shell part 2 helpers with one example each.
- Size guard re-baselined after the merge with main (#60): 217971 bytes.
- New: `Button` (`@reika-ds/react`) and `button()` (`@reika-ds/web`) share one markup and styles (`_button.scss`; web.css mirrors them). Kinds follow Carbon: `primary`, `secondary`, `tertiary`, `ghost`, `danger` (red solid fill, Carbon's danger), `danger-tertiary` (red outline), `danger-ghost` (red text). `danger-solid` is an accepted alias of `danger`. Sizes sm 32px, md 44px, lg 48px. Options: `wide`, `iconOnly` with `count`, `icon` (trailing), `loading` (spinner, aria-busy), `brand` (signed-out pages), `idp` (48px identity-provider button with a logo slot).
- Breaking: `@reika-ds/react` `Button` is the new implementation (it was a Carbon passthrough). Carbon's meanings are kept: `danger` is the red fill, and the web class `rds-btn--danger` is the same fill. Mapping for HUB: `.app-btn--danger` (outline) → `danger-tertiary`; the old text-only red `danger` is now `danger-ghost`.
- New: `InlineNotification` (`@reika-ds/react`): `text`, `action`, `wide` (no 46rem cap); role status for info and success, alert for warning and error. Web: `notice()`.
- New: toast queue. `ToastProvider` and `useToast()` (`@reika-ds/react`); `toast()` returns `{ id, dismiss }` (`@reika-ds/web`). At most 3 visible, default timeout 6 s, hover or focus pauses, action (for example Undo), aria-live polite region.
- Deprecated: `UpdateToast`. Use `useToast()`.
- New: `Tabs` (`@reika-ds/react`, roving focus, Left/Right/Home/End) and `tabs()` plus `tabsController()` (`@reika-ds/web`).
- New: `Stepper` (`@reika-ds/react`) and `stepper()` (`@reika-ds/web`): state in words (Done, Current step, Not started, Needs attention), aria-current on the current step.
- New: `Sheet` contract (`@reika-ds/react`): `primary.onSubmit` (return false or throw to keep open; a thrown message shows in the error slot), `error` slot, `footer` slot, `halves` footer, `size="sm"`, `placement="panel"` (full screen on phone, right-side panel from 42rem), body scrolls with the footer pinned, focus returns to the opener.
- Fix: the body of a `Sheet` now scrolls while the footer stays pinned.

- New: DataTable props: `caption`, `loading`, `error` (+ `onRetry`), `rowHref`, `rowActions`, `rowMenu` (overflow), `onToggle` (toggle column), `columnVisibility` (picker), `stickyHeader`, `phoneCards` (label: value card mode below md), `pagination.pageBase` (0 or 1).
- New: ListRow props: `tile`, `selectable`/`selected`/`onSelectChange`, `titleHref`, `menu`, `action`, `details` (disclosure), `variant` dense/danger/ghost; `ListRowGroupHeader` (aria-expanded).
- New: StatusTag kinds `ok`, `err`, `grey` (aliases of good, bad, neutral); `person` chip with Avatar.
- New: `Avatar` (circle or crest), `Badge` (count bubble, max+), `Skeleton`, `InlineLoading` (aria-live).
- New: `Progress` kinds `meter` (width from --rds-meter-value) and `segments` (yes/pending/no with legend).
- New: `Stat` `variant="kpi"`, `MoneyStat` (VND, source, as-of), `StatGroup` (three figures, never summed), `CardGrid`.
- New: `CodeSnippet` (copy), `LogView`, `Sparkline`, `BarChart`, `LineChart`, `DonutChart` (plain SVG, --rk-chart-1..5, table fallback).
- New (web): `dataTable`, `itemGroup`, `avatar`, `badge`, `skeleton`, `inlineLoading`, `meter`, `segmentBar`, `stat`, `moneyStat`, `statGrid`, `statGroup`, `cardGrid`, `clickableCard`, `codeSnippet`, `logView`, `sparkline`, `barChart`, `lineChart`, `donutChart`; `tag` kinds, `person`, `remove`; `listItem` `select`, `disclosure`, `leadingTile`; `timelineItem` `dot` and `redacted`; `section` `untitled`.
- New (web): `web-container.css` (container-query breakpoints for the DataTable phone cards, stat and card grids). Deviation from the no-width-media rule in `web.css`, kept out of it on purpose; for review.
- Baseline: `reika-ds.css` size re-baselined (components grew about 13.8 KB across the kit).

- New: `@reika-ds/data` `createSync(store, { push, pull, intervalMs?, onState? })`: flushes the outbox, acks what the server confirms, pulls with the server-issued cursor (`null` first; persisted in the store) and merges last-write-wins. Exponential backoff with jitter (cap 5 min), pauses offline and resumes on `online`, one cycle at a time. Returns `state`, `subscribe`, `syncNow` and `stop`.
- New: `@reika-ds/data` `wipeAll()`: deletes every `reika-data:*` database for this origin (global sign-out). Tracks database names in `localStorage["reika-data:dbs"]` for browsers without `indexedDB.databases()`.
- New: `@reika-ds/react` `useSync(sync)`: returns the sync state and re-renders on change.
- New: forms kit in `@reika-ds/react`: `PasswordInput`, `OtpInput` (boxes or single field, paste fills all boxes), `NumberInput` (locale and VND format, `parseLocaleNumber`), `DateInput` (dd/mm/yyyy, native picker, extras slot, auto value with override), `Checkbox`, `Radio`, `RadioGroup` (rows, selectable variant), `SegmentedControl` (role radiogroup), `Combobox` (listbox, keyboard, async `loadOptions`, add-new option), `FileUpload` (drop zone, list, progress, per-file errors), `CopyField`, `FormSection`, `FormActions`, `FieldGrid`.
- New: `Field` `layout="inline"` and a required mark; error text has an icon.
- Test: `Toggle` role=switch covered by a test (existing wrapper, unchanged).
- New: plain-HTML forms in `@reika-ds/web`: `field`, `input`, `textarea`, `select`, `searchInput`, `passwordInput`, `otpInput`, `numberInput`, `dateInput`, `checkbox`, `radio`, `radioGroup`, `toggle`, `segmented`, `combobox`, `fileUpload`, `copyField`, `formSection`, `formActions`, `fieldGrid`; `enhanceForms(root)` adds the JS behaviour. Forms submit without JS.
- Styles: `_form-input.scss` mixins; bundle size guard re-baselined (about 37 KB of new component CSS).
- Fix: `Field` `layout="inline"` is side by side from md, stacked on phone.
- New: `@reika-ds/tokens` completes 1.0: `--rk-font`, `--rk-font-serif`, `--rk-font-mono`, `--rk-font-email`; `--rk-font-sans` is the full stack with CJK fallbacks (same name).
- New: `@reika-ds/tokens` sizes and widths: `--rk-fs-10`, `--rk-fs-11`, `--rk-fs-24`, `--rk-fs-heading-page`, `--rk-icon-lg`, `--rk-w-xs/sm/md/lg`, `--rk-email-w`, `--rk-control-h`, `--rk-focus-ring-w`, `--rk-nav-h`.
- New: `@reika-ds/tokens` breakpoints as `--rk-bp-*` (tokens.css) and `_breakpoints.scss` (`$rk-bp-*`); 767px legacy documented.
- New: `@reika-ds/tokens` `--rk-radius` (0), `--rk-cat-1..5` (per theme), `--rk-brand-green-hover` and `-active`.
- Changed: `--rk-radius-pill` is 999px (was 62.5rem); tags and chips only.
- New: `dist/tokens.literal.json`: email-safe export (`light`, `dark`, `email`; literals only, no `var()` or `color-mix`). `dist/tokens.json` keeps its resolved shape.
- New: `dist/frappe-bridge.css`: Frappe desk variables mapped to REIKA tokens.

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
