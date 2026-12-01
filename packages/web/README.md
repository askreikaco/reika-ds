# @reika-ds/web

HTML-string helpers and CSS for apps without React: server-rendered pages and build-free PWAs. Plain ES modules,
no runtime dependency. Same rules as the rest of REIKA DS (conv §36): one component per pattern with variants and
show options, tokens only, fluid layout, 44px touch targets, one link per item plus at most one trailing action.

## Use

```html
<link rel="stylesheet" href="tokens.css"> <!-- from @reika-ds/tokens/dist -->
<link rel="stylesheet" href="web.css">    <!-- from @reika-ds/web/dist -->
```

```js
import { list, listItem, section, toolbar, tag, iconButton, menu, menuController, raw } from '@reika-ds/web';

main.innerHTML = section({
  title: 'Relations',
  count: '3',
  toolbar: raw(toolbar({ search: { label: 'Search relations' }, actions: [{ label: 'Add', icon: 'add' }] })),
  body: raw(list(rows.map((r) => ({ title: r.name, meta: r.role, href: `#person/${r.id}` })))),
});
menuController(document, { onSelect: ({ value }) => run(value) });
```

- **Escaping:** every text option is escaped. Pass markup made by another helper with `raw()`; never pass user
  data through `raw()`. `attrs` refuses `on*` and `style`; links go through `safeHref` (`javascript:`/`data:` → `#`).
- **Build-free apps** copy `dist/` (pinned release + `SHA256SUMS`) instead of installing.
- **Catalogue:** `dist/catalog.html` renders every component × variant in light and dark (review surface and
  visual-baseline source). Build with `npm run build -w packages/web`.

## Components

### listItem / list
One item in a list. Variants: `row` (default; hairline between rows), `card` (own layer), `compact` (pickers,
autocomplete, menus), `tree` (indented by `depth` 0–12 with a guide line), `table-row` (a `<tr>`; `cells` after the
title; `list(items, { variant: 'table-row', head })` wraps it in a table), `ghost` (accent text, no divider: a quiet
add or more row under a list).
Options: `title`, `href`, `meta`, `leading`, `badges`, `trailing`, `action`, `depth`, `muted`, `current`,
`show: { leading, meta, badges, trailing, chevron }`, `attrs`, `linkAttrs`.
- `attrs`: an object (values escaped) or a string (raw markup you trust, e.g. `'data-rvx aria-expanded="false"'`).
- `chevron: true`: shows the chevron without `href` (a button row that opens a sheet or menu).
- `density: 'dense'`: tighter padding (the 44px touch target stays). `tone: 'danger'`: red title.
- Do: make the whole item one link; put the editor action in `action` (an `iconButton` option object) — it renders
  as a sibling, and the chevron is dropped.
- Don't: nest buttons or links inside the item; build a look-alike row by hand; hide meaning in colour only.

### section
Titled block. Variants `card` (layer + border) and `plain`. Options: `title`, `count`, `toolbar`, `body`, `footer`,
`level` (2–4), `fold: { open }` (native `<details>`, works without JS), `id`.
- Do: one section per topic; put its search/filter/add in `toolbar`.
- Don't: nest card sections inside card sections.

### toolbar
Search field plus icon buttons on one line; the search takes the free space. Options: `search: { label,
placeholder, value, name, id }`, `actions` (iconButton options or `raw()`), `count`, `sticky` (opaque background at
the top of its scroll container, so nothing shows through).
- Do: give the search a real `label` (visually hidden). Don't: offset a sticky toolbar by a fixed amount inside an
  iframe or a container that already sits below the app bar.

### tag
Short label. Tones `gray` (filled), `info`, `success`, `warning`, `error`, `accent` (border + dot; text stays
primary, so contrast always passes). Sizes `md`, `sm`. `as: 'button'` + `pressed` for filter chips.
- Don't: rely on tone colour alone; keep the text meaningful.

### iconButton
44px square button. Requires `label` (accessible name, also the tooltip). Options: `icon`, `tone` (`primary`,
`danger`), `pressed`, `haspopup` + `expanded` + `controls` (menu triggers), `attrs`. Icons: `iconNames`.

### menu + openMenu + menuController
`openMenu(anchor, { title, items })` mounts a menu next to the anchor and removes it on close. Call it from the
anchor's click handler: a second call on the same anchor closes the menu. Items: `{ label, onSelect, attrs, tone: 'danger',
divider: true, disabled, href }`. `attrs` values are escaped; `divider` puts a separator before the item; the title is a
visible heading. Focus goes to the first item on open; Escape and a choice return focus to the anchor; a tap outside
closes it. `aria-expanded` is set on the anchor while it is open.

`menu({ id, label, items })` renders a hidden `role="menu"` (items also take `attrs`, `tone` and `divider`). The trigger
is an `iconButton` with `haspopup: 'menu', controls: id`. `menuController(document, { onSelect })` (one per document):
- a second tap on the same trigger closes the menu; another trigger switches menus;
- Escape closes and returns focus to the trigger; a tap outside closes it; arrow keys move between items;
- opens below when it fits, else above; if neither fits it takes the larger side and scrolls inside — it never covers
  its own trigger.

### sheet / confirm + sheetController
Native `<dialog>` as a bottom sheet (full width on phones, capped at the form measure and centred when wide).
`sheet({ id, title, body, actions, closeLabel })`; `confirm({ id, title, message, confirmLabel, cancelLabel,
danger })`. `sheetController(document, { onConfirm })` wires `[data-rds-close]`, `[data-rds-confirm]` and backdrop
taps; open with `.open(id)`. Focus returns to whatever opened the dialog when it closes (buttons, Escape, backdrop).
Options: `closeSelector` adds extra close markers (e.g. `'[data-fpx]'`); `onClose: { [id]: fn }` runs per sheet.
A trigger with `data-rds-open="<id>"` opens that sheet on click. `openSheet(id, { onClose })` (exported) opens a sheet
without a controller; `onClose({ id, dialog, returnValue })` runs once when it closes. `sheet({ ..., class })` adds
extra classes to the dialog (`rds-sheet-d` stays). Focus returns to the opener on every close route.

`confirm()` markup takes these extra options (all optional; the old options render as before, plus `role` and the
hidden error slot):
- `note`: text or `raw()`; a callout with `role="note"` above the controls. `noteTone`: `'info'` (default) or `'danger'` (error colour on the left border and text).
- `role`: `'dialog'` by default, `'alertdialog'` when `danger` is true; an explicit `role` wins.
- `initialFocus`: `'cancel'` (default) | `'confirm'` | `'heading'`, used by `openConfirm`.
- `typeToConfirm: { value, label }`: a text input; OK stays disabled until the input, trimmed, NFC-normalised and
  lower-cased, equals `value` (same normalisation).
- `reason: { label, min = 3, max = 500 }`: a textarea; OK stays disabled until the trimmed length is in `[min, max]`.
- `errorText`: generic message shown when a rejected `onConfirm` has no `message`.
- `danger: true` also sets `data-danger` on the confirm button.

`openConfirm(o)` (exported) mounts the dialog in `document.body`, shows it modal and returns a Promise:
- resolves `{ ok: true }` (or `{ ok: true, reason }` with `reason` set, trimmed) when OK succeeds;
- resolves `{ ok: false }` on Escape, cancel, the close button or a backdrop tap, and calls `o.onCancel()`;
- `o.onConfirm(payload)` may return a promise: OK is disabled with `aria-busy="true"` while it runs; it closes on
  resolve; on reject, `err.message` (or `o.errorText`) is shown in the `role="alert"` slot and OK is re-enabled;
- the node is removed on close and focus returns to the element that had it before opening.
Each dialog uses its own callbacks; the global `sheetController` `onConfirm` is not called for these dialogs.

```js
const r = await openConfirm({
  title: 'Delete person?', message: 'This cannot be undone.', danger: true,
  confirmLabel: 'Delete', cancelLabel: 'Keep', initialFocus: 'cancel',
  typeToConfirm: { value: 'DELETE', label: 'Type DELETE to confirm' },
  reason: { label: 'Why?', min: 3, max: 500 },
  onConfirm: ({ reason }) => api.remove(id, reason), // may return a promise
  errorText: 'Could not delete. Try again.',
});
if (r.ok) { /* done */ }
```

### infoTip (toggletip)
`infoTip(text, { id, label })`: an ⓘ button (44px target, accessible name `label`) and a hidden popover with `id`.
Tap or click opens it; a second tap, Escape or a tap outside closes it, and focus stays on the trigger. Served by the
same `menuController` (no extra script). Use it for "why / what does this mean" detail, never for warnings, errors or
costs (those stay visible). Keep one-line helper text visible; put longer rules behind a toggletip or a link.

### timelineItem / timeline
One entry on a timeline: date column (year + optional `sub`, e.g. the age), rail, box. Variants: `card` (personal or
family events), `band` (a span such as a reign), `quiet` (context such as a historical event — lighter than any
card). Options: `date`, `sub`, `title`, `kind`, `body`, `tag`, `href`, `external` (new tab, `rel="noopener"`).

### emptyState
`emptyState({ title, text, action, variant: 'block' | 'inline' })`, `role="status"`.

### pictogram(name, { label })
`'passkey' | 'authenticator' | 'email-code'`: 64px simple SVG (no Carbon pictogram exists). Colours come from `--cds-*` classes.
Decorative unless `label` is set.

### kanban({ label, columns, moveHref, labels })
Columns (`{ id, title, cards: [{ id, title, meta }] }`) with header and count. On a phone the columns scroll sideways with
snap. Each card has a `Move to…` `<details>` menu of links; `moveHref(card, fromId, toId)` builds each link (default `#`).
No JS needed.

### ratingBars, scoreBadge, ratingInput
`ratingBars({ criteria: [{ id, label, value }], max, label })`: one 1-5 bar per criterion with its value.
`scoreBadge({ score, max, label })`: overall score, one decimal. `ratingInput({ name, label, criteria, value })`: a
radiogroup per criterion with five 44px native radios; the form submits `name-criterionId`.

### redactedText({ label, block })
`Hidden for privacy` placeholder (accessible name = `label`). `block: true` fills the line. Pass a translated label.

### thumbGrid({ images: [{ src, alt }], label })
Square thumbnails in a grid; each links to the full image (opens without JS). The React `ImageViewer` (dialog gallery)
needs JS and is React only for now.

### Shell part 2 helpers
One line each; all return markup (use `raw()` to pass markup into another helper). Controllers are JS; the markup works without them where noted.
- `menuController(document, { onSelect })`: menus, Home and End, Tab closes. `tooltipController(document)`: hover and focus tooltips, Escape hides.
- `popover({ id, label, body })`: a text button that opens a panel (e.g. filters or a summary); second tap, Escape or outside tap closes it.
- `sheet({ id, title, body, placement: 'panel', size: 'sm', halves: true, submit: true })`: `placement: 'panel'` is a right panel from md and full screen on phone; `submit` adds an error slot; `sheetController(document, { onSubmit })` keeps the sheet open when the handler returns false or throws (the message shows in the slot).
- `pageHeader({ title, back: { label, href }, subtitle, meta, actions, level })`: title block with back link and actions (wraps on phone).
- `recordHeader({ title, back, tags, external: { label, href }, actions })`: record page header; the external link opens in a new tab.
- `toolbar({ id, filters, filterCount, chips: [{ label, href }], clear: { href } })`: filters inline from md; below 42rem they move behind a Filter button with a count (`toolbarController`).
- `publicFrame({ brand, barEnd, body, footer })`: signed-out page on the g100 top bar; primary actions inside use `button(label, { brand: true })`.
- `authCard({ logo, title, body, footer })`: the sign-in card, at most `--rk-auth-w` (27.5rem), 16px gutters on phone.
- `themeChoice({ name, value })`: light, system or dark as three 44px segments; `themeController(document)` applies it.
- `languageSelect({ id, name, value })`: select for vi, en, 简体中文, 日本語, 한국어 (each option carries its `lang`).
- `stateBlock({ kind, title, message, action })`: kinds `success`, `error`, `expired`, `redirecting`, `empty`.
- `syncIndicator({ status, lastSyncAt, queued, error })`: live status line (`role="status"`); `syncText()` gives the text alone.
- `outboxBanner({ count, action })`: "N changes waiting to send" with a retry slot; renders nothing at 0.
- `maskedValue(value, { keep, canReveal })`: "•••• 123"; the full value is written into the markup only when `canReveal` is true.
- `lockedState({ title, role, message, action })`: a locked or no-access note with the lock icon.

### Icons and tokens
Icons are Carbon shapes: `ICONS` in `src/html.js` holds the 32px paths copied from `@carbon/icons-react` 11.92.0
(Apache-2.0), and the 1.0 additions from `@carbon/icons` 11.89 `svg/32`. Every name renders an `<svg>` with `viewBox="0 0 32 32"` (tested).

Full list (77): chevron-left, chevron-right, chevron-down, add, information, close, trash-can, launch, chart-column, download, edit,
logout, checkmark, checkmark-filled, checkmark-outline, time, user, user-multiple, calendar, shopping-bag, renew, locked, error-filled,
warning-filled, warning-alt-filled, settings, idea, document, map, plug, building, share, overflow-menu-vertical,
overflow-menu-horizontal, menu, search, enterprise, location, calculator, star, notification, wallet, view, view-off, activity, bot,
cloud, home, list, money, policy, chart-line-data, data-backup, password, rocket, in-progress, mobile-download, send, link, laptop,
login, switcher, fingerprint-recognition, arrows-vertical, filter, email, flash, portfolio, upload, copy; plus star-filled, sun, moon,
tree-view-alt, book, flag, chart-bar, checkmark (earlier set: see `iconNames`). No custom icon files and no hand-drawn icons: a new icon is a new `ICONS` entry copied from Carbon, and
`test/fixtures/carbon-icons-32.json` must list it. Colours, sizes and motion come only from `--rk-*` / `--cds-*` (`@reika-ds/tokens`);
the modal scrim is `--rk-scrim` (Carbon overlay in both themes).

### button
Text button: `primary`, `outline`, `ghost`, `danger`; `href` renders a link styled as a button.

## Plain HTML: load order

A plain-HTML page (no React, no bundler) loads these files from the `dist/` folder of `@reika-ds/web`, in this order:

```html
<link rel="stylesheet" href="tokens.css">            <!-- --rk-* and --cds-* custom properties (light :root, dark) -->
<link rel="stylesheet" href="reika-ds.min.css">      <!-- Carbon base (reset, body font, components) + reika-ds styles -->
<link rel="stylesheet" href="web.css">               <!-- list, table, menu, toast ... WITH web-container.css folded in -->
<link rel="stylesheet" href="fonts/fonts.css">       <!-- IBM Plex @font-face, self-hosted -->
<script type="module" src="rds-shell.js"></script>   <!-- only if you use <rds-app-frame> -->
```

- `web.css` already contains `web-container.css` (the DataTable phone cards, stat grid and card grid column breakpoints).
  The build folds it in, so loading `web.css` alone is enough. `web-container.css` is still shipped for pages that link it;
  linking both is harmless.
- `reika-ds.min.css` here is the web build, Carbon's full CSS with the reika-ds styles. It is not the same file as
  `@reika-ds/styles/dist/reika-ds.min.css`, which has the tokens, theme and reika styles but no Carbon base or body font.
  Use `@reika-ds/styles` only when you already load Carbon's base yourself.
- Order matters for the custom properties: `tokens.css` first, so the Carbon file's `:root` and dark values match the tokens.
- The demo `dist/display-demo.html` loads exactly these files, and the phone-card test in the Playwright check uses it.

## Web components (app shell)

`dist/rds-shell.js` defines the REIKA app shell as custom elements for plain HTML pages (no build, no React). It renders the
same DOM and classes as the React `AppShell` (README "Plain HTML" in the repo root), in the light DOM, so the shared CSS applies.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<rds-app-frame app-name="Example app" current="tasks" page-title="Tasks" persist-key="example.nav" intercept-links>
  <button slot="header-end" type="button">Action</button>
  <!-- page content -->
</rds-app-frame>
<script type="module" src="rds-shell.js"></script>
<script type="module">
  const frame = document.querySelector('rds-app-frame');
  frame.nav = { groups: [{ id: 'work', label: 'Work', items: [{ id: 'tasks', label: 'Tasks', href: '#tasks', badge: 4 }] }], tabs: [{ id: 'tasks', label: 'Tasks', href: '#tasks' }], more: { id: 'more', href: '#more' } };
  frame.switcher = { apps: [{ id: 'bot', label: 'Reika Bot', href: '#bot' }], currentId: 'bot' };
  frame.back = { href: '#home', phoneOnly: true };      // or { onClick: fn }
  frame.addEventListener('rds-navigate', (e) => route(e.detail.href));
</script>
```

- `<rds-app-frame>`: attributes `app-name`, `current` (id of the current item), `page-title` (phone header title), `theme` (see below), `persist-key` (rail or expanded choice in localStorage, guarded), `no-collapse`, `task-mode` (no bottom tabs), `intercept-links`. Children with `slot="header-end"` go to the header's right side; other children are the page content. Properties: `nav` ({groups, tabs, more, moreActive}), `switcher` ({apps, currentId, signIn}), `back` ({href | onClick, label, phoneOnly}), `appIcon` (SVG markup), `labels`.
- `<rds-side-nav>` (42rem and up) and `<rds-bottom-nav>` (below 42rem) work alone: `items` (groups, or a flat list for the side nav; the tabs for the bottom nav), `current`, `more`, `moreActive`, `persist-key`, `no-collapse`, `intercept-links`.
- Nav items: `{ id, label, href, icon, badge, dot }`. `icon` is SVG markup from the host (a 32-grid Carbon icon); `badge` a count; `dot` a small indicator.
- `theme`: `light` (g10), `dark` (g100), `system` (default: g10 or g100 by `prefers-color-scheme`, follows changes), or a Carbon
  theme name (`white`, `g10`, `g90`, `g100`). The header bar stays g100 in every theme.
- Phone header: the switcher stays first, then the back control (`phone-switcher-with-back="off"` hides the switcher when back shows). The bar title is centred on the bar itself.
- `<rds-app-frame>` footer: children with `slot="footer"` (account, sign-out rows) sit in the side nav above the collapse row.
- No-JS fallback (1.0.3): a `<rds-app-frame>` shows its nav before the script runs (JavaScript off, or `rds-shell.js` not yet defined). Put a plain nav as a direct child of the frame, with `<a>` links, and a sign-out form in `slot="footer"`:
  ```html
  <a class="rds-skip-link" href="#main">Skip to content</a>
  <rds-app-frame app-name="Example app" current="home" page-title="Home" intercept-links>
    <form slot="footer" method="post" action="/logout">…</form>
    <nav aria-label="Main"><ul><li><a href="/home" aria-current="page">Home</a></li><li><a href="/tasks">Tasks</a></li></ul></nav>
    <div id="main"><h1>Home</h1>…</div>
  </rds-app-frame>
  ```
  Before the element is defined, the nav shows as one wrapping row of links above the content, at every width (fluid, no breakpoint), and the header-end and footer slots show in the flow. Once `rds-shell.js` defines the element, every direct-child `<nav>` without a slot is removed and the shell draws its own navs (side and tab bar) from the `nav` property, so set `nav` in your script. A `<nav>` inside the page content is not touched. The page content must not be a `<main>` element (the frame wraps it in one). Checked in Chrome with JavaScript off and with the script blocked (`test/release-103.e2e.test.js`).
- File upload (1.0.3): `fileUpload({ multiple: false })` is single mode (a new choice replaces the file). With JS, each chosen file has a Remove button labelled with its name, and `fileUploadController(wrap)` sets progress (`setProgress(file, pct)`) and the result (`setResult(file, ok, msg)`) on the `role="status"` line. Without JS the native input shows the choice; choosing again replaces it (there is no per-file remove without JS).
- `listItem({ as: 'button', title })` renders a real `<button class="rds-item__hit">` for action rows (Sign out): same visuals, keyboard and focus ring.
- Side-nav links are at least 48px tall (the touch-target token).
- `silent-update` (on by default; `silent-update="off"` to turn it off): a waiting service worker is activated and the page
  reloads only at a safe moment: a route change (`rds-navigate` on the frame counts), the tab visible again after 5 minutes
  hidden, or 60 s without input. Never while a busy key is set: `window.rdsMarkBusy(key)` before a form or upload,
  `window.rdsClearBusy(key)` after.
- `[data-rds-page-title]`: an in-page heading with this attribute is hidden on phone (below 42rem) when `page-title` is set,
  because the bar shows the title there. Tablet and desktop keep it.
- Nav icons use the icon tokens: `--cds-icon-secondary`, and `--cds-icon-primary` for the current item (not the link colour).
- `intercept-links`: a same-origin click on a nav link, tab, back link or switcher row is cancelled and fires `rds-navigate` (bubbles) with `detail.href`. Without it the links behave as normal anchors.
- The side nav and the bottom tabs switch in CSS only. JS reads the width for the header (switch or back), the tab bar state and the default rail (expanded from 66rem).
- Aliases `<rk-app-frame>`, `<rk-side-nav>`, `<rk-bottom-nav>` are the same elements.
- Offline: `rds-shell.js`, `reika-ds.min.css` and `fonts/` are everything a page needs. The catalogue page `web-components.html` is the demo.
- `reika-ds.min.css` in this package is Carbon's full CSS (base reset, body font, component rules) followed by the reika-ds styles, for plain-HTML pages only. React apps must NOT load it: they already load Carbon through `@carbon/styles` and `@reika-ds/styles`, and a second copy duplicates the Carbon rules. Its `@font-face` rules are removed; `fonts/fonts.css` provides the fonts.

## Tests
`npm test -w packages/web`: escaping and unsafe links, structure and a11y attributes per component and variant, the
menu controller in jsdom (toggle, Escape, outside tap, switching, selection, arrow keys), CSS rules (no raw hex/px/
rem, no numeric z-index, no width media queries, hover only under `(hover: hover)`, every emitted class styled),
deterministic build; the shell elements in jsdom (render, current, rail persist, phone and desktop, rds-navigate, switcher, standalone nav). `npm run lint -w packages/web` runs the consumer lint on `web.css`.
