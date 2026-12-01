// Browser checks (1.0.2), run with playwright-core on a Chrome binary. Loads the documented plain-HTML order only:
// tokens.css, reika-ds.min.css, web.css, fonts. Skipped when no Chrome is found (set REIKA_CHROME to its path).
// 1. A .rds-tag in the shell header-end slot is vertically centred on the header (within 1px) at 390 and 1440.
// 2. A toast() at 390 sits above the phone bottom tab bar (toast bottom <= tab bar top).
// 3. Tags in a column flex parent at 390 keep their own width (they do not stretch).
import { createReadStream, existsSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium } from 'playwright-core';
import { build } from '../scripts/build.mjs';

const CHROME = process.env.REIKA_CHROME || '/usr/bin/google-chrome';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const hasChrome = existsSync(CHROME);

let server;
let base;
let browser;
let outDir;

beforeAll(async () => {
  if (!hasChrome) return;
  outDir = await build(mkdtempSync(join(tmpdir(), 'rds-web-e2e-')));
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
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await new Promise((r) => (server ? server.close(r) : r()));
}, 60_000);

async function page(width) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/web-shell2.html`, { waitUntil: 'load' });
  await p.waitForSelector('.rds-app-shell__header-end .rds-tag');
  return { p, ctx };
}

describe.skipIf(!hasChrome)('shell layout in Chrome', { timeout: 60_000 }, () => {
  it.each([390, 1440])('a header-end tag is centred on the header at %i px (within 1px)', async (width) => {
    const { p, ctx } = await page(width);
    const r = await p.evaluate(() => {
      const tag = document.querySelector('.rds-app-shell__header-end .rds-tag').getBoundingClientRect();
      const header = document.querySelector('.rds-app-shell__header').getBoundingClientRect();
      return { offset: (tag.top + tag.height / 2) - (header.top + header.height / 2), tagH: tag.height, headerH: header.height };
    });
    expect(Math.abs(r.offset)).toBeLessThanOrEqual(1);
    await ctx.close();
  });

  it('a toast at 390 px sits above the phone bottom tab bar', async () => {
    const { p, ctx } = await page(390);
    // A string, not a function: the test runner would rewrite a dynamic import inside a function passed to evaluate.
    const r = await p.evaluate(`(async () => {
      const { toast } = await import('./toast.js');
      toast({ title: 'Saved', text: 'Check of the bottom clearance', timeout: 0 });
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const t = document.querySelector('.rds-toast').getBoundingClientRect();
      const bar = document.querySelector('.rds-app-shell__tabbar').getBoundingClientRect();
      return { toastBottom: t.bottom, barTop: bar.top, barH: bar.height };
    })()`);
    expect(r.barH).toBeGreaterThan(0);
    expect(r.toastBottom).toBeLessThanOrEqual(r.barTop);
    await ctx.close();
  });

  it('tags in a column flex parent at 390 px keep their own width', async () => {
    const { p, ctx } = await page(390);
    const r = await p.evaluate(() => {
      const box = document.createElement('div');
      box.style.cssText = 'display:flex;flex-direction:column;align-items:stretch;inline-size:320px;';
      for (const label of ['Open', 'Review needed before the deadline']) {
        const t = document.createElement('span');
        t.className = 'rds-tag rds-tag--md';
        t.textContent = label;
        box.append(t);
      }
      document.body.append(box);
      return [...box.children].map((t) => t.getBoundingClientRect().width);
    });
    expect(r[0]).toBeLessThan(320 - 40);
    expect(r[1]).toBeLessThan(320 - 40);
    expect(r[0]).toBeLessThan(r[1]);
    await ctx.close();
  });
});

// 4. No overlap (1.0.2): with a long title (phone) or app name (desktop) and a long header-end pill, the title or name
// ends before the end slot starts, and the end slot stays inside the bar.
describe.skipIf(!hasChrome)('header slots never overlap', { timeout: 60_000 }, () => {
  it.each([390, 1440])('title or name ends before the header-end slot at %i px', async (width) => {
    const { p, ctx } = await page(width);
    const r = await p.evaluate(() => {
      const frame = document.querySelector('rds-app-frame');
      frame.setAttribute('page-title', 'Example page title that is very long and keeps going on and on');
      frame.setAttribute('app-name', 'Example application name that is very long and keeps going on');
      const pill = document.querySelector('.rds-app-shell__header-end .rds-tag');
      pill.querySelector('span').textContent = 'Example status: a very long status label that keeps going on and on';
      pill.setAttribute('title', pill.textContent);
      return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const bar = document.querySelector('.rds-app-shell__header').getBoundingClientRect();
        const end = document.querySelector('.rds-app-shell__header-end').getBoundingClientRect();
        const titleEl = document.querySelector('.rds-app-shell__title');
        const titleVisible = titleEl && getComputedStyle(titleEl).display !== 'none';
        const left = titleVisible ? titleEl.getBoundingClientRect() : document.querySelector('.rds-app-shell__name').getBoundingClientRect();
        res({ titleVisible: Boolean(titleVisible), leftRight: left.right, endLeft: end.left, endRight: end.right,
          endWidth: end.width, barWidth: bar.width, barRight: bar.right });
      })));
    });
    expect(r.leftRight).toBeLessThanOrEqual(r.endLeft);
    expect(r.endRight).toBeLessThanOrEqual(r.barRight + 0.5);
    if (width === 390) {
      expect(r.titleVisible).toBe(true);
      expect(r.endWidth).toBeLessThanOrEqual(r.barWidth / 2 + 1);
    }
    await ctx.close();
  });
});
