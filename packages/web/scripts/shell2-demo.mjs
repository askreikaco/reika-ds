// Shell part 2 demo (1.0): every new plain-HTML piece in one page, built to dist/web-shell2.html. It loads the same
// CSS as the other demos (tokens, IBM Plex, reika-ds.min.css, web.css) and the modules from this folder, so it works
// offline. Sections: tooltip, popover, menu; sheets (panel, sm, halves, submit with error); page and record header;
// toolbar with filters, count and chips; app shell (rds-app-frame, switcher tile, rail, skip link, no-JS nav);
// public frame and auth card; theme and language; states, sync, outbox, masked value, locked state.
import { authCard, button, popover, iconButton, infoTip, languageSelect, lockedState, maskedValue, menu, outboxBanner, pageHeader, publicFrame, raw, recordHeader, sheet, skipLink, stateBlock, syncIndicator, tag, themeChoice, toolbar, tooltip } from '../src/index.js';

const section = (id, title, body) => `<section class="s2-demo__section" id="${id}" aria-labelledby="${id}-t"><h2 class="s2-demo__title" id="${id}-t">${title}</h2><div class="s2-demo__grid">${body}</div></section>`;
const cell = (label, html) => `<div class="s2-demo__cell"><span class="s2-demo__label">${label}</span>${html}</div>`;

const ICON_MENU = 'overflow-menu-vertical';

// No-JS page: the same CSS, no scripts. The side and bottom navs carry server-rendered links; they show before the
// custom elements are defined (:not(:defined) in web.css). Built to dist/web-shell2-nojs.html.
export function renderShell2NoJs() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>@reika-ds/web · Shell part 2, no JavaScript</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
</head>
<body>
<main class="s2-demo" style="padding: var(--rk-sp-05); display: grid; gap: var(--rk-sp-05);">
  <h1 class="s2-demo__title" style="margin: 0; font-size: var(--rk-fs-4); font-weight: 400; color: var(--cds-text-primary);">No JavaScript: nav links stay visible</h1>
  <rds-side-nav current="shell2">
    <ul>
      <li><a href="#s2-shell" aria-current="page">Example shell</a></li>
      <li><a href="#s2-header">Example docs</a></li>
      <li><a href="#s2-toolbar">Example settings</a></li>
    </ul>
  </rds-side-nav>
  <rds-bottom-nav current="shell2">
    <ul>
      <li><a href="#s2-shell" aria-current="page">Example tasks</a></li>
      <li><a href="#s2-header">Example docs</a></li>
      <li><a href="#s2-toolbar">Example settings</a></li>
    </ul>
  </rds-bottom-nav>
  <p class="s2-demo__note" style="margin: 0; color: var(--cds-text-secondary);">Example: this page has no script. The links above are plain HTML; once rds-shell.js loads, the elements draw their own nav.</p>
</main>
</body>
</html>
`;
}

export function renderShell2Demo() {
  const sections = [
    section('s2-tip', '1. Tooltip, popover, menu', [
      cell('tooltip on an icon button (hover, focus; Escape hides)', tooltip('Example copy the link', { id: 'tip-copy', child: iconButton({ label: 'Example copy', icon: 'copy' }) })),
      cell('popover with content (flips at the edge)', popover({ id: 'pop-1', label: 'Example details', body: raw('<p class="s2-demo__note">Example: 3 items, 1 waiting to sync.</p>') })),
      cell('info tip (existing toggletip)', infoTip('Example help text', { id: 'info-1', label: 'Example what is this' })),
      cell('menu: arrows, Home, End, Escape returns focus', iconButton({ label: 'Example actions', icon: ICON_MENU, haspopup: 'menu', controls: 'menu-1' }) + menu({ id: 'menu-1', label: 'Example actions', items: [{ label: 'Example edit' }, { label: 'Example copy' }, { label: 'Example delete', tone: 'danger' }] })),
    ].join('')),

    section('s2-sheet', '2. Sheet contract: submit, error slot, halves footer, panel', [
      cell('panel on md and up, full screen at 390 (opens a submit sheet)', button('Example open panel', { attrs: { 'data-rds-open': 'sheet-panel' }, variant: 'outline' })),
      cell('sm sheet, two-button halves footer', button('Example open sm', { attrs: { 'data-rds-open': 'sheet-sm' }, variant: 'outline' })),
      sheet({
        id: 'sheet-panel', title: 'Example edit listing', placement: 'panel', submit: true,
        body: raw('<div class="s2-demo__sheetbody"><label class="s2-demo__label" for="s2-name">Example name</label><input id="s2-name" class="rds-field__input" name="name" placeholder="Example: empty name makes save fail">' + '<p class="s2-demo__note">Example line for the scrolling body.</p>'.repeat(14) + '</div>'),
        actions: raw(button('Example cancel', { variant: 'ghost', attrs: { 'data-rds-close': true } }) + button('Example save', { attrs: { 'data-rds-submit': 'save' } })),
      }),
      sheet({
        id: 'sheet-sm', title: 'Example confirm', size: 'sm', halves: true, submit: true, body: raw('<p class="s2-demo__note">Example: save these changes? The sheet stays open if saving fails.</p>'),
        actions: raw(button('Example back', { variant: 'outline', attrs: { 'data-rds-close': true } }) + button('Example save', { attrs: { 'data-rds-submit': 'save-sm' } })),
      }),
    ].join('')),

    section('s2-header', '3. Page header and record header', [
      cell('page header: back link, h1 and action in one row', pageHeader({ title: 'Example listings', back: { label: 'Example home', href: '#s2-header' }, subtitle: 'Example subtitle line.', actions: raw(button('Example add')) })),
      cell('record header: tags, external link (new tab), actions', recordHeader({ title: 'Example listing 12', back: { label: 'Example listings', href: '#s2-header' }, tags: raw(tag('Example open', { tone: 'info' }) + tag('Example district 1')), external: { label: 'Example source', href: 'https://example.com/12' }, actions: raw(button('Example edit', { variant: 'outline' })) })),
    ].join('')),

    section('s2-toolbar', '4. Toolbar: filters, count badge, chips, Clear filters', [
      cell('desktop: filters inline; phone: Filter button with count, filters in a sheet', toolbar({
        id: 'tb-1',
        search: { label: 'Example search', placeholder: 'Example search' },
        filters: raw('<label class="s2-demo__label">Example status <select name="status"><option>All</option><option>open</option></select></label><label class="s2-demo__label">Example area <select name="area"><option>All</option><option>district 1</option></select></label><label class="s2-demo__label">Example kind <select name="kind"><option>All</option><option>type A</option></select></label>'),
        filterCount: 2,
        filterSheetId: 'tb-1-filters',
        chips: [{ label: 'Example open', href: '#s2-toolbar' }, { label: 'Example district 1', href: '#s2-toolbar' }],
        clear: { href: '#s2-toolbar' },
        actions: [{ label: 'Example add', icon: 'add', tone: 'primary' }],
        count: 'Example 12 results',
      })),
    ].join('')),

    section('s2-shell', '5. App shell: switcher tile, status pill, rail, skip link, no-JS nav, links', [
      cell('skip link (press Tab first)', skipLink({ href: '#s2-shell', label: 'Example skip to content' })),
      cell('link style', `<p class="s2-demo__note">Example text with a <a class="rds-link" href="#s2-shell">standalone link</a> in it.</p>`),
      cell('no-JS nav: see web-shell2-nojs.html (links shown before the elements define)', '<p class="s2-demo__note">Example: the page without scripts keeps its nav links.</p>'),
    ].join('')),

    section('s2-public', '6. Public frame and auth card', [
      cell('signed-out page (frame sits in this box)', `<div class="s2-demo__frame">${publicFrame({
        skipLabel: 'Example skip to content',
        brand: raw('<img src="brand/reika-logo-dark.png" alt="REIKA" class="rds-logo">'),
        body: raw(authCard({ logo: raw('<img src="brand/reika-logo-dark.png" alt="" class="rds-logo">'), title: 'Example sign in', body: raw('<p class="s2-demo__note">Example form fields go here.</p>' + button('Example continue', { brand: true })) })),
        footer: 'Example footer: help and terms',
      })}</div>`),
    ].join('')),

    section('s2-theme', '7. Theme and language', [
      cell('theme: light, system, dark (applies data-theme)', themeChoice({ name: 'theme', value: 'system', labels: { legend: 'Example theme', system: 'Example system', light: 'Example light', dark: 'Example dark' } })),
      cell('language', languageSelect({ id: 'lang', value: 'vi', label: 'Example language' })),
    ].join('')),

    section('s2-states', '8. States, sync, outbox, masked value, locked', [
      cell('success', stateBlock({ kind: 'success', title: 'Example saved', message: 'Example the change is stored.' })),
      cell('error', stateBlock({ kind: 'error', title: 'Example failed', message: 'Example try again later.', action: raw(button('Example retry', { variant: 'outline' })) })),
      cell('expired', stateBlock({ kind: 'expired', title: 'Example session ended', message: 'Example sign in again.', action: raw(button('Example sign in', { variant: 'outline' })) })),
      cell('redirecting', stateBlock({ kind: 'redirecting', title: 'Example moving you', message: 'Example to the bank page.' })),
      cell('empty', stateBlock({ kind: 'empty', title: 'Example nothing yet', message: 'Example add the first item.' })),
      cell('sync: synced', syncIndicator({ status: 'synced', lastSyncAt: new Date('2026-12-01T09:05:00+07:00'), queued: 0, error: null }, { labels: { synced: 'Đã đồng bộ lúc {time}' } })),
      cell('sync: queued', syncIndicator({ status: 'idle', lastSyncAt: null, queued: 3, error: null }, { labels: { queued: '{count} thay đổi đang chờ' } })),
      cell('sync: offline', syncIndicator({ status: 'offline', lastSyncAt: null, queued: 0, error: null }, { labels: { offline: 'Ngoại tuyến' } })),
      cell('sync: error', syncIndicator({ status: 'error', lastSyncAt: null, queued: 0, error: 'Example' }, { labels: { error: 'Lỗi đồng bộ' } })),
      cell('outbox banner', outboxBanner({ count: 4, labels: { text: '{count} thay đổi chưa gửi' }, action: raw(button('Example retry', { variant: 'ghost' })) })),
      cell('masked value, reveal allowed', maskedValue('0123456789', { canReveal: true, labels: { show: 'Example show', hide: 'Example hide' } })),
      cell('masked value, no reveal', maskedValue('0123456789')),
      cell('locked: needs finance role', lockedState({ title: 'Example needs the finance role', role: 'Role: Example finance' })),
    ].join('')),
  ].join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>@reika-ds/web · Shell part 2</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<style>
/* demo chrome only (not part of the library) */
.s2-demo { display: grid; gap: var(--rk-sp-07); padding: var(--rk-sp-05); max-inline-size: var(--rk-content-w-wide, 80rem); }
.s2-demo__title { margin: 0 0 var(--rk-sp-04); font-size: var(--rk-fs-4); line-height: var(--rk-lh-4); font-weight: 400; color: var(--cds-text-primary); }
.s2-demo__grid { display: grid; gap: var(--rk-sp-05); align-items: start; }
.s2-demo__cell { display: grid; gap: var(--rk-sp-03); min-inline-size: 0; }
.s2-demo__label { color: var(--cds-text-secondary); font-size: var(--rk-fs-1); line-height: var(--rk-lh-1); }
.s2-demo__note { margin: 0; color: var(--cds-text-secondary); font-size: var(--rk-fs-2); line-height: var(--rk-lh-2); }
.s2-demo__frame { border: 1px solid var(--cds-border-subtle-01); overflow: hidden; max-block-size: 40rem; overflow-y: auto; }
.s2-demo__frame .rk-public { min-block-size: 0; }
.s2-demo .rds-field__input { min-block-size: var(--rk-touch-min); padding-inline: var(--rk-sp-04); border: 0; border-block-end: 1px solid var(--cds-border-strong-01); background: var(--cds-field-01); color: var(--cds-text-primary); font: inherit; }
.s2-demo select { min-block-size: var(--rk-touch-min); background: var(--cds-field-01); color: var(--cds-text-primary); border: 0; border-block-end: 1px solid var(--cds-border-strong-01); padding-inline: var(--rk-sp-03); font: inherit; }
.s2-demo__sheetbody { display: grid; gap: var(--rk-sp-03); }
.s2-demo__footer-note { color: var(--cds-text-secondary); }
@media (min-width: 42rem) { .s2-demo__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
</head>
<body>
<rds-app-frame app-name="REIKA DS" current="shell2" page-title="Shell part 2" persist-key="s2.shell.nav" intercept-links silent-update="off" theme="system">
  <span slot="header-end" class="rds-tag rds-tag--sm rds-tag--info" title="Example status: open"><span>Example status: open</span></span>
  <div class="s2-demo">
    <h1 class="s2-demo__title">Shell part 2: menus, headers, toolbar, frames, states</h1>
    ${sections}
  </div>
</rds-app-frame>
<script type="module" src="rds-shell.js"></script>
<script type="module">
import { sheetController, menuController, tooltipController, toolbarController, themeController, revealController } from './index.js';
const frame = document.querySelector('rds-app-frame');
frame.nav = {
  groups: [{ id: 'work', items: [{ id: 'shell2', label: 'Example shell', href: '#s2-shell' }, { id: 'docs', label: 'Example docs', href: '#s2-header' }] }],
  tabs: [{ id: 'shell2', label: 'Example shell', href: '#s2-shell' }, { id: 'docs', label: 'Example docs', href: '#s2-header' }],
};
frame.switcher = {
  apps: [
    { id: 'bot', label: 'Example bot', subtitle: 'Example dashboard', href: '#bot', badge: 'open' },
    { id: 'ledger', label: 'Example ledger', href: '#ledger' },
  ],
  currentId: 'bot',
  signIn: { label: 'Example sign in', href: '#sign-in' },
};
const sheets = sheetController(document, {
  onSubmit: ({ dialog, name }) => {
    if (name === 'save') {
      const input = dialog.querySelector('input[name=name]');
      if (input && !input.value.trim()) throw new Error('Example: the name is empty. Type a name and save again.');
    }
    return true;
  },
});
menuController(document, { onSelect: ({ value }) => { document.title = 'Example: ' + (value || 'chosen'); } });
tooltipController(document);
toolbarController(document);
themeController(document, { storageKey: 's2-theme' });
revealController(document);
</script>
</body>
</html>
`;
}
