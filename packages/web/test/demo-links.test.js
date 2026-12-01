import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { build } from '../scripts/build.mjs';

const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

// Files the published tarball contains, as npm pack reports them (paths relative to the package root).
function packedFiles() {
  const json = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: WEB_DIR, encoding: 'utf8' });
  const [{ files }] = JSON.parse(json);
  return new Set(files.map((f) => f.path));
}

// Relative href/src values of a page, without query or fragment.
function relativeRefs(html) {
  const refs = [];
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const v = m[1];
    if (/^(?:[a-z]+:|\/|#)/i.test(v)) continue;
    refs.push(v.split(/[?#]/)[0]);
  }
  return refs;
}

describe('web demo links resolve in the packed tarball', () => {
  it('every relative link of web-components.html, and the url() of fonts.css, is in the tarball file list', async () => {
    await build(join(WEB_DIR, 'dist'));
    const packed = packedFiles();
    const html = readFileSync(join(WEB_DIR, 'dist', 'web-components.html'), 'utf8');

    const refs = relativeRefs(html);
    expect(refs).toEqual(expect.arrayContaining(['tokens.css', 'fonts/fonts.css', 'reika-ds.min.css', 'rds-shell.js']));
    for (const ref of refs) {
      expect(packed.has(join('dist', ref).split('\\').join('/')), `demo link ${ref}`).toBe(true);
    }

    // fonts.css points at the woff2 files next to it; they must ship too.
    const fontsCss = readFileSync(join(WEB_DIR, 'dist', 'fonts', 'fonts.css'), 'utf8');
    for (const m of fontsCss.matchAll(/url\("([^"]+)"\)/g)) {
      const target = posix.join('dist/fonts', m[1]);
      expect(packed.has(target), `font ${target}`).toBe(true);
    }
  }, 120_000);
});
