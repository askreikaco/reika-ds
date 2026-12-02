// Browser checks for 1.0.3, in Chrome with playwright-core. Skipped when no Chrome is found (REIKA_CHROME sets its path).
// Loads the documented plain-HTML order only (tokens.css, reika-ds.min.css, web.css, the module scripts).
// 1. Upload: single mode replaces the file; Remove drops a file; the role=status line shows progress and the result.
// 2. No-JS app frame: with JavaScript off, and with rds-shell.js blocked (before customElements.define), the side and
//    bottom nav links are visible and sized as touch targets, and the content is visible.
// 3. Bottom-nav count badge at 390 (web rds-bottom-nav and React AppShell): outside the icon's central 60% box, clear of
//    the label, above it.
// 4. formActions sticky at 390: its bottom is at or above the bottom nav top at each scroll position.
// REIKA_SHOTS=<dir> also writes the screenshots (light and dark) there.
import { createReadStream, existsSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium } from 'playwright-core';
import { build as esbuild } from 'esbuild';
import { build } from '../scripts/build.mjs';

const CHROME = process.env.REIKA_CHROME || '/usr/bin/google-chrome';
const SHOTS = process.env.REIKA_SHOTS || '';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const hasChrome = existsSync(CHROME);

const HEAD = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="reika-ds.min.css"><link rel="stylesheet" href="web.css">';

const FRAME_NAV = `
  <nav aria-label="Main"><ul>
    <li><a href="#home" aria-current="page">Home</a></li><li><a href="#tasks">Tasks</a></li><li><a href="#inbox">Inbox</a></li><li><a href="#more">More</a></li></ul></nav>`;

const FIXTURES = {
  // No-JS frame: the fallback navs and content as the documented pattern writes them.
  'nojs-frame.html': `<!doctype html><html lang="en"><head>${HEAD}<script type="module" src="rds-shell.js"></script></head><body>
<rds-app-frame app-name="Workforce" current="home">${FRAME_NAV}
  <div class="page"><h1>Content</h1><p>Body text that must stay visible without JavaScript.</p></div>
  <div slot="header-end"><a href="#sign-in">Sign in</a></div>
</rds-app-frame></body></html>`,
  // The WORKFORCE skeleton: skip link, frame with a slotted sign-out form, a plain <nav> child and page content.
  'workforce-nojs.html': `<!doctype html><html lang="en"><head>${HEAD}</head><body>
<a class="rds-skip-link" href="#main">Skip to content</a>
<rds-app-frame app-name="Workforce" current="home" page-title="Home" persist-key="workforce.nav" intercept-links>
  <form slot="footer" method="post" action="/logout"><button type="submit" class="rds-btn rds-btn--ghost">Sign out</button></form>
  <nav class="wf-nojs" aria-label="Main"><ul>
    <li><a href="#home" aria-current="page">Home</a></li><li><a href="#tasks">Tasks</a></li><li><a href="#inbox">Inbox</a></li><li><a href="#more">More</a></li></ul></nav>
  <div id="main"><h1>Home</h1><p>Body text.</p><footer><a class="rds-link rds-link--standalone" href="#help">Help</a></footer></div>
</rds-app-frame>
<script type="application/json" id="wf-shell-data">{}</script>
<script type="module" src="rds-shell.js"></script>
<script type="module">
  const frame = document.querySelector('rds-app-frame');
  const items = [
    { id: 'home', label: 'Home', icon: 'overflow-menu-horizontal', href: '#home' },
    { id: 'tasks', label: 'Tasks', icon: 'overflow-menu-horizontal', href: '#tasks' },
    { id: 'inbox', label: 'Inbox', icon: 'overflow-menu-horizontal', href: '#inbox' },
    { id: 'more', label: 'More', icon: 'overflow-menu-horizontal', href: '#m' } ];
  frame.nav = { groups: [{ id: 'main', label: 'Main', items }], tabs: items };
</script></body></html>`,
  // Phone tab bar with a count badge on one tab (web), upgraded by rds-shell.js.
  'badge-web.html': `<!doctype html><html lang="en"><head>${HEAD}<script type="module" src="rds-shell.js"></script></head><body>
<rds-app-frame app-name="Workforce" current="home" id="f"><div class="page"><h1>Content</h1></div></rds-app-frame>
<script type="module">
document.getElementById('f').nav = { groups: [], tabs: [
  { id: 'home', label: 'Home', icon: 'overflow-menu-horizontal', href: '#home' },
  { id: 'tasks', label: 'Tasks', icon: 'overflow-menu-horizontal', href: '#tasks', badge: 12 },
  { id: 'inbox', label: 'Inbox', icon: 'overflow-menu-horizontal', href: '#inbox' },
  { id: 'more', label: 'More', icon: 'overflow-menu-horizontal', href: '#m' } ] };
</script></body></html>`,
  // Long form with formActions at the end, in a frame with a phone tab bar.
  'actions.html': `<!doctype html><html lang="en"><head>${HEAD}<script type="module" src="rds-shell.js"></script></head><body>
<rds-app-frame app-name="Workforce" current="tasks" id="f"><div class="page" style="padding:16px"><h1>Form</h1>
${'<p>Long line of body copy for the scroll test.</p>'.repeat(60)}
<div class="rds-form-actions" role="group" aria-label="Form actions" id="fa"><button type="button" class="rds-btn rds-btn--secondary">Cancel</button><button type="button" class="rds-btn">Save</button></div>
</div></rds-app-frame>
<script type="module">
document.getElementById('f').nav = { groups: [], tabs: [
  { id: 'home', label: 'Home', icon: 'overflow-menu-horizontal', href: '#home' },
  { id: 'tasks', label: 'Tasks', icon: 'overflow-menu-horizontal', href: '#tasks' },
  { id: 'inbox', label: 'Inbox', icon: 'overflow-menu-horizontal', href: '#inbox' },
  { id: 'more', label: 'More', icon: 'overflow-menu-horizontal', href: '#m' } ] };
</script></body></html>`,
  // Upload: a multiple and a single-file picker, with enhanceForms() and the controller.
  'upload.html': `<!doctype html><html lang="en"><head>${HEAD}</head><body style="padding:16px"><div id="root"></div>
<script type="module">
import * as F from './index.js';
document.getElementById('root').innerHTML =
  F.fileUpload({ label: 'Supporting documents', name: 'docs', accept: '.pdf,image/*', helper: 'PDF or image, up to 5 MB' }) +
  F.fileUpload({ label: 'Contract', name: 'contract', accept: '.pdf', multiple: false });
F.enhanceForms(document);
window.uploadController = (wrap) => F.fileUploadController(wrap);
</script></body></html>`,
  // React AppShell on a phone, bundled from packages/react/src (see the badge test).
  'badge-react.html': `<!doctype html><html lang="en"><head>${HEAD}</head><body><div id="root"></div><script type="module" src="react-shell.js"></script></body></html>`,
};

let server;
let base;
let browser;
let outDir;

// Bundles the React AppShell (phone tab bar with a count badge) for the browser, from the package source.
async function bundleReactShell(dir) {
  const entry = join(dir, 'react-shell-entry.tsx');
  writeFileSync(
    entry,
    `import { createRoot } from 'react-dom/client';
import { AppShell } from '${join(repo, 'packages/react/src/AppShell/AppShell.tsx')}';
import { Home, Task, Notification, Settings } from '@carbon/icons-react';
const nav = { groups: [], tabs: [
  { id: 'home', label: 'Home', icon: Home, href: '#home' },
  { id: 'tasks', label: 'Tasks', icon: Task, href: '#tasks', badge: 12 },
  { id: 'inbox', label: 'Inbox', icon: Notification, href: '#inbox' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '#settings' } ] };
createRoot(document.getElementById('root')).render(<AppShell appName="Workforce" nav={nav} currentId="home"><div className="page"><h1>Content</h1></div></AppShell>);
`,
  );
  const result = await esbuild({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    write: false,
    nodePaths: [join(repo, 'node_modules')],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  });
  writeFileSync(join(dir, 'react-shell.js'), result.outputFiles[0].text);
}

beforeAll(async () => {
  if (!hasChrome) return;
  outDir = await build(mkdtempSync(join(tmpdir(), 'rds-web-103-')));
  for (const [name, html] of Object.entries(FIXTURES)) writeFileSync(join(outDir, name), html);
  await bundleReactShell(outDir);
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(outDir, path === '/' ? 'web-shell2.html' : path);
    if (!file.startsWith(outDir) || !existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
}, 180_000);

afterAll(async () => {
  await browser?.close();
  await new Promise((r) => (server ? server.close(r) : r()));
}, 60_000);

const shot = async (p, name) => {
  if (SHOTS) await p.screenshot({ path: join(SHOTS, `${name}.png`) });
};

// Upload: the file input, the enhanced list and the status line.
describe.skipIf(!hasChrome)('file upload in Chrome (1.0.3)', { timeout: 60_000 }, () => {
  it.each(['light', 'dark'])('single mode replaces the file, Remove drops one, the status line shows progress and result (%s, 390)', async (scheme) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, colorScheme: scheme });
    const p = await ctx.newPage();
    await p.goto(`${base}/upload.html`, { waitUntil: 'load' });
    const multi = p.locator('input[name="docs"]');
    const single = p.locator('input[name="contract"]');
    expect(await single.getAttribute('multiple')).toBeNull();
    expect(await multi.getAttribute('multiple')).not.toBeNull();

    await single.setInputFiles({ name: 'first.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(100) });
    await single.setInputFiles({ name: 'second.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(300) });
    const singleItems = await p.locator('input[name="contract"]').evaluate((i) => [...i.closest('[data-rds-file-upload]').querySelectorAll('[data-rds-file-list] li')].map((l) => l.dataset.fileName));
    expect(singleItems).toEqual(['second.pdf']);

    await multi.setInputFiles([
      { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2048) },
      { name: 'b.png', mimeType: 'image/png', buffer: Buffer.alloc(900) },
    ]);
    await p.getByRole('button', { name: 'Remove a.pdf' }).click();
    expect(await multi.evaluate((i) => [...i.files].map((f) => f.name))).toEqual(['b.png']);
    await expect(p.locator('[name="docs"]').evaluate((i) => i.closest('[data-rds-file-upload]').querySelector('[role=status]').textContent)).resolves.toBe('a.pdf removed');

    await p.evaluate(() => {
      const wrap = document.querySelector('input[name="docs"]').closest('[data-rds-file-upload]');
      const up = window.uploadController(wrap);
      up.setProgress('b.png', 40);
    });
    expect(await p.locator('[role=status]').first().textContent()).toBe('Uploading b.png, 40%');
    expect(await p.locator('progress').count()).toBe(1);
    await p.evaluate(() => window.uploadController(document.querySelector('input[name="docs"]').closest('[data-rds-file-upload]')).setResult('b.png', true));
    expect(await p.locator('[role=status]').first().textContent()).toBe('b.png uploaded');
    expect(await p.locator('progress').count()).toBe(0);
    await p.evaluate(() => window.uploadController(document.querySelector('input[name="docs"]').closest('[data-rds-file-upload]')).setResult('b.png', false, 'Network error, try again'));
    expect(await p.locator('[role=status]').first().textContent()).toBe('Network error, try again');
    await shot(p, `upload-${scheme}-390`);
    await ctx.close();
  });

  it('the 1280 light upload screenshot', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
    const p = await ctx.newPage();
    await p.goto(`${base}/upload.html`, { waitUntil: 'load' });
    await p.locator('input[name="docs"]').setInputFiles([{ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2048) }]);
    await shot(p, 'upload-light-1280');
    await ctx.close();
  });
});

// No-JS app frame: links visible and touch-sized, content visible.
async function frameChecks(p, width) {
  return p.evaluate((width) => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const sideLinks = [...document.querySelectorAll('rds-app-frame > nav a')];
    const page = document.querySelector('.page');
    return {
      width,
      sideVisible: sideLinks.map(visible),
      sideHeights: sideLinks.map((a) => a.getBoundingClientRect().height),
      contentVisible: visible(page) && visible(page.querySelector('h1')),
      headerEndVisible: visible(document.querySelector('[slot="header-end"] a')),
      defined: customElements.get('rds-app-frame') !== undefined && document.querySelector('rds-app-frame').matches(':defined'),
    };
  }, width);
}

function expectNoJsFrame(r) {
  expect(r.contentVisible).toBe(true);
  expect(r.headerEndVisible).toBe(true);
  // One row of links at every width: all visible and at least 44px tall.
  expect(r.sideVisible.length).toBe(4);
  expect(r.sideVisible.every(Boolean)).toBe(true);
  expect(r.sideHeights.every((h) => h >= 44)).toBe(true);
}

describe.skipIf(!hasChrome)('rds-app-frame without JavaScript (1.0.3)', { timeout: 60_000 }, () => {
  it.each([390, 1280])('WORKFORCE skeleton, JS off: the plain nav links and the slotted sign-out form are visible (%i)', async (width) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(`${base}/workforce-nojs.html`, { waitUntil: 'load' });
    const r = await p.evaluate(() => {
      const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
      const links = [...document.querySelectorAll('rds-app-frame > nav a')];
      return {
        links: links.map((a) => ({ v: vis(a), h: a.getBoundingClientRect().height })),
        form: vis(document.querySelector('rds-app-frame > form[slot="footer"] button')),
        h1: vis(document.querySelector('#main h1')),
      };
    });
    expect(r.links.length).toBe(4);
    expect(r.links.every((l) => l.v && l.h >= 44)).toBe(true);
    expect(r.form).toBe(true);
    expect(r.h1).toBe(true);
    await shot(p, `workforce-nojs-${width}`);
    await ctx.close();
  });

  it('WORKFORCE skeleton, upgraded: the fallback nav is dropped, the shell draws its nav and keeps the footer form', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage();
    await p.goto(`${base}/workforce-nojs.html`, { waitUntil: 'load' });
    await p.waitForSelector('.rds-app-shell__sidenav');
    const r = await p.evaluate(() => ({
      fallback: document.querySelectorAll('rds-app-frame > nav.wf-nojs').length,
      sideLinks: document.querySelectorAll('.rds-app-shell__sidenav a').length,
      footerForm: document.querySelectorAll('.rds-app-shell__side-footer form').length,
      mainH1: document.querySelectorAll('.rds-app-shell__main #main h1').length,
    }));
    expect(r.fallback).toBe(0);
    expect(r.sideLinks).toBeGreaterThanOrEqual(4);
    expect(r.footerForm).toBe(1);
    expect(r.mainH1).toBe(1);
    await ctx.close();
  });

  it.each([390, 1280])('JS disabled: nav links visible and touch-sized, content visible (%i)', async (width) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(`${base}/nojs-frame.html`, { waitUntil: 'load' });
    expect(await p.evaluate(() => document.querySelector('rds-app-frame').matches(':defined'))).toBe(false);
    expectNoJsFrame(await frameChecks(p, width));
    await shot(p, `nojs-frame-${width}`);
    await ctx.close();
  });

  it.each([390, 1280])('before customElements.define: rds-shell.js blocked, nav links visible (%i)', async (width) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    await ctx.route('**/rds-shell.js', (route) => route.abort());
    const p = await ctx.newPage();
    await p.goto(`${base}/nojs-frame.html`, { waitUntil: 'load' });
    expect(await p.evaluate(() => document.querySelector('rds-app-frame').matches(':defined'))).toBe(false);
    expectNoJsFrame(await frameChecks(p, width));
    await ctx.close();
  });

  it.each(['light', 'dark'])('dark and light screenshots of the no-JS frame at 390 (%s)', async (scheme) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false, colorScheme: scheme });
    const p = await ctx.newPage();
    await p.goto(`${base}/nojs-frame.html`, { waitUntil: 'load' });
    await shot(p, `nojs-frame-${scheme}-390`);
    await ctx.close();
  });
});

// Bottom-nav count badge: the box of the badge against the icon glyph (its central 60%) and the label.
const BADGE_MEASURE = (sel) => {
  const R = (e) => {
    const x = e.getBoundingClientRect();
    return { x: x.left, y: x.top, r: x.right, b: x.bottom };
  };
  const badgeEl = document.querySelector(sel);
  const wrap = badgeEl.closest('.rds-app-shell__icon-wrap');
  const glyph = R(wrap.querySelector('svg'));
  const w = glyph.r - glyph.x;
  const h = glyph.b - glyph.y;
  const central = { x: glyph.x + w * 0.2, y: glyph.y + h * 0.2, r: glyph.r - w * 0.2, b: glyph.b - h * 0.2 };
  const item = wrap.closest('li');
  const labels = [...item.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('.rds-app-shell__icon-badge'));
  const badge = R(badgeEl);
  const hit = (a, c) => a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b;
  return {
    badge,
    central,
    glyph,
    intersectsCentral: hit(badge, central),
    intersectsGlyph: hit(badge, glyph),
    intersectsLabel: labels.map((l) => hit(badge, R(l))),
    aboveLabel: labels.map((l) => badge.b <= R(l).y),
  };
};

function expectBadgeClear(m) {
  expect(m.intersectsCentral).toBe(false);
  expect(m.intersectsLabel.every((v) => v === false)).toBe(true);
  expect(m.aboveLabel.every(Boolean)).toBe(true);
  // Sits on the top-end corner: starts at or after the glyph's end edge, and its bottom is within the icon band.
  expect(m.badge.x).toBeGreaterThanOrEqual(m.glyph.r - 0.5);
}

describe.skipIf(!hasChrome)('bottom-nav count badge at 390 (1.0.3)', { timeout: 60_000 }, () => {
  it('web rds-app-frame phone tab bar: badge clear of the glyph central box and the label', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    await p.goto(`${base}/badge-web.html`, { waitUntil: 'load' });
    await p.waitForSelector('.rds-app-shell__icon-badge');
    const m = await p.evaluate(BADGE_MEASURE, '.rds-app-shell__icon-badge');
    expectBadgeClear(m);
    await shot(p, 'badge-web-390');
    await ctx.close();
  });

  it('React AppShell phone tab bar: badge clear of the glyph central box and the label', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    await p.goto(`${base}/badge-react.html`, { waitUntil: 'load' });
    await p.waitForSelector('.rds-app-shell__icon-badge');
    const m = await p.evaluate(BADGE_MEASURE, '.rds-app-shell__icon-badge');
    expectBadgeClear(m);
    await shot(p, 'badge-react-390');
    await ctx.close();
  });
});

describe.skipIf(!hasChrome)('formActions above the phone bottom nav (1.0.3)', { timeout: 60_000 }, () => {
  it.each([0, 400, 100000])('at 390, scroll %i: formActions bottom is at or above the bottom nav top', async (y) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    await p.goto(`${base}/actions.html`, { waitUntil: 'load' });
    await p.waitForSelector('.rds-app-shell__tabbar');
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForTimeout(50);
    const r = await p.evaluate(() => ({
      actions: document.getElementById('fa').getBoundingClientRect().bottom,
      nav: document.querySelector('.rds-app-shell__tabbar').getBoundingClientRect().top,
    }));
    expect(r.actions).toBeLessThanOrEqual(r.nav);
    if (y === 0) await shot(p, 'actions-above-nav-390');
    await ctx.close();
  });
});
