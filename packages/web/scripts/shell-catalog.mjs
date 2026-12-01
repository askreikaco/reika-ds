// Web components catalogue page: the app shell (rds-app-frame) as plain HTML, offline. Written by build.mjs as
// dist/web-components.html, next to rds-shell.js, reika-ds.min.css, tokens.css and fonts/.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Carbon icons from @reika-ds/assets (32 grid, dark variant), as inline SVG for nav items and tabs.
const ICON_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'icons', 'svg', 'dark');
function carbonIcon(name) {
  const src = readFileSync(join(ICON_DIR, `${name}.svg`), 'utf8');
  const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false">${inner}</svg>`;
}

export function renderShellCatalog() {
  const icons = { tasks: carbonIcon('task'), docs: carbonIcon('report'), settings: carbonIcon('settings') };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>@reika-ds/web · Web components</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<style>
/* demo chrome only (not part of the library) */
.demo { display: grid; gap: var(--rk-sp-05); max-inline-size: var(--rk-measure-text); padding: var(--rk-sp-05); }
.demo p { margin: 0; }
.demo code { font-family: 'IBM Plex Mono', monospace; }
/* the demo action is a text button in the header: centre its label like an icon action */
.cds--header__action { align-items: center; }
</style>
</head>
<body>
<rds-app-frame app-name="Example app" current="tasks" page-title="Tasks" persist-key="demo.shell.nav" intercept-links>
  <button type="button" slot="header-end" class="cds--header__action" aria-label="Demo action">Demo</button>
  <div class="demo">
    <h1 class="cds--type-productive-heading-03">Web components</h1>
    <p>This page is the <code>&lt;rds-app-frame&gt;</code> shell in plain HTML. Resize the window: below 42rem the bottom tabs show, from 66rem the side nav expands. The rail choice is stored under <code>demo.shell.nav</code>.</p>
    <p>Clicks on the nav and the tabs dispatch <code>rds-navigate</code>. The page below handles it.</p>
    <p id="last">Last navigation: none yet.</p>
  </div>
</rds-app-frame>
<script type="module" src="rds-shell.js"></script>
<script type="module">
const frame = document.querySelector('rds-app-frame');
const ids = { tasks: 'Tasks', docs: 'Docs', settings: 'Settings' };
const icons = ${JSON.stringify(icons)};
frame.nav = {
  groups: [
    { id: 'work', label: 'Work', items: [
      { id: 'tasks', label: 'Tasks', href: '#tasks', icon: icons.tasks, badge: 4 },
      { id: 'docs', label: 'Docs', href: '#docs', icon: icons.docs, dot: true },
    ] },
    { id: 'account', items: [{ id: 'settings', label: 'Settings', href: '#settings', icon: icons.settings }] },
  ],
  tabs: [
    { id: 'tasks', label: 'Tasks', href: '#tasks', icon: icons.tasks, badge: 4 },
    { id: 'docs', label: 'Docs', href: '#docs', icon: icons.docs },
    { id: 'settings', label: 'Settings', href: '#settings', icon: icons.settings },
  ],
  more: { id: 'more', href: '#more' },
};
frame.switcher = {
  apps: [
    { id: 'bot', label: 'Reika Bot', subtitle: 'Dashboard', href: '#bot', badge: 'open' },
    { id: 'ledger', label: 'Ledger', href: 'https://example.com/', external: true, badge: 'beta' },
  ],
  currentId: 'bot',
  signIn: { label: 'Sign in', href: '#sign-in' },
};
frame.addEventListener('rds-navigate', (e) => {
  const id = e.detail.href.replace(/^#/, '');
  if (ids[id]) frame.setAttribute('current', id);
  frame.setAttribute('page-title', ids[id] || 'Page');
  document.getElementById('last').textContent = 'Last navigation: ' + e.detail.href;
});
</script>
</body>
</html>
`;
}
