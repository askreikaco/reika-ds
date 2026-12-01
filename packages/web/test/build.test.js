import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { build } from '../scripts/build.mjs';

describe('build', () => {
  it('writes the same files byte for byte twice, catalogue and shell demo included', async () => {
    const a = await build(mkdtempSync(join(tmpdir(), 'rds-web-a-')));
    const b = await build(mkdtempSync(join(tmpdir(), 'rds-web-b-')));
    const names = readdirSync(a).sort();
    expect(names).toEqual([
      'brand',
      'catalog.html',
      'components.js',
      'confirm.js',
      'controls.js',
      'display-demo.html',
      'extras.js',
      'fonts',
      'forms-controller.js',
      'forms.js',
      'html.js',
      'index.js',
      'menu-controller.js',
      'rds-shell.js',
      'reika-ds.min.css',
      'tabs.js',
      'toast.js',
      'tokens.css',
      'web-buttons.html',
      'web-components.html',
      'web-container.css',
      'web-csp.html',
      'web-extras.html',
      'web-forms.html',
      'web-shell2-nojs.html',
      'web-shell2.html',
      'web.css',
    ]);
    for (const n of names) {
      if (statSync(join(a, n)).isDirectory()) {
        expect(readdirSync(join(b, n))).toEqual(readdirSync(join(a, n)));
        for (const f of readdirSync(join(a, n))) expect(readFileSync(join(b, n, f)).equals(readFileSync(join(a, n, f))), `${n}/${f}`).toBe(true);
      } else {
        expect(readFileSync(join(b, n)).equals(readFileSync(join(a, n))), n).toBe(true);
      }
    }
  });

  it('the catalogue renders every component in light and dark', async () => {
    const out = await build(mkdtempSync(join(tmpdir(), 'rds-web-c-')));
    const html = readFileSync(join(out, 'catalog.html'), 'utf8');
    for (const cls of ['rds-item--row', 'rds-item--card', 'rds-item--compact', 'rds-item--tree', 'rds-item--table-row', 'rds-section--card', 'rds-section--fold', 'rds-tbar', 'rds-tag--error', 'rds-ibtn', 'rds-menu', 'rds-sheet-d', 'rds-tl--band', 'rds-tl--quiet', 'rds-empty--block', 'rds-btn--danger']) {
      expect(html, cls).toContain(cls);
    }
    expect(html).toContain('data-theme="light"');
    expect(html).toContain('data-theme="dark"');
  });

  it('the web components page is a plain HTML shell demo that loads the offline bundle', async () => {
    const out = await build(mkdtempSync(join(tmpdir(), 'rds-web-d-')));
    const html = readFileSync(join(out, 'web-components.html'), 'utf8');
    expect(html).toContain('<rds-app-frame');
    expect(html).toContain('src="rds-shell.js"');
    expect(html).toContain('href="reika-ds.min.css"');
    expect(html).not.toMatch(/https?:\/\/(?!example\.com)/);
  });

  it('rds-shell.js is one self-contained module: no imports, no network', async () => {
    const out = await build(mkdtempSync(join(tmpdir(), 'rds-web-e-')));
    const js = readFileSync(join(out, 'rds-shell.js'), 'utf8');
    expect(js).not.toMatch(/^\s*import\s/m);
    expect(js).not.toMatch(/\bfrom\s+['"]/);
    expect(js).not.toMatch(/https?:\/\//);
  });
});
