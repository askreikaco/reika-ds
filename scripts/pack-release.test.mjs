import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { assertTagMatches, packRelease } from './pack-release.mjs';

const VERSION = '1.10.0';
const TARBALLS = [
  'reika-ds-assets-1.10.0.tgz',
  'reika-ds-data-1.10.0.tgz',
  'reika-ds-react-1.10.0.tgz',
  'reika-ds-styles-1.10.0.tgz',
  'reika-ds-tokens-1.10.0.tgz',
  'reika-ds-web-1.10.0.tgz',
];

let out;

beforeAll(() => {
  out = mkdtempSync(join(tmpdir(), 'reika-ds-release-test-'));
  packRelease({ outDir: out });
}, 600_000);

const packageJson = (file) =>
  JSON.parse(
    execFileSync('tar', ['-xzOf', join(out, file), 'package/package.json'], {
      encoding: 'utf8',
    }),
  );

describe('pack-release', () => {
  it('packs exactly six tarballs and no other files besides SHA256SUMS', () => {
    const names = readdirSync(out).sort();
    expect(names).toEqual([...TARBALLS, 'SHA256SUMS'].sort());
  });

  it('rewrites internal deps to the exact release asset URLs', () => {
    const react = packageJson('reika-ds-react-1.10.0.tgz');
    const styles = packageJson('reika-ds-styles-1.10.0.tgz');
    const tokens = packageJson('reika-ds-tokens-1.10.0.tgz');
    const web = packageJson('reika-ds-web-1.10.0.tgz');
    const data = packageJson('reika-ds-data-1.10.0.tgz');
    const assets = packageJson('reika-ds-assets-1.10.0.tgz');
    expect(assets.name).toBe('@reika-ds/assets');
    expect(assets.version).toBe(VERSION);

    expect(react.dependencies['@reika-ds/styles']).toBe(
      'https://github.com/askreikaco/reika-ds/releases/download/v1.10.0/reika-ds-styles-1.10.0.tgz',
    );
    expect(styles.dependencies['@reika-ds/tokens']).toBe(
      'https://github.com/askreikaco/reika-ds/releases/download/v1.10.0/reika-ds-tokens-1.10.0.tgz',
    );
    expect(tokens.dependencies?.['@reika-ds/styles']).toBeUndefined();
    expect(web.dependencies ?? {}).toEqual({});

    expect(data.version).toBe(VERSION);
    expect(data.dependencies ?? {}).toEqual({});

    for (const pj of [react, styles, tokens, web]) {
      expect(pj.version).toBe(VERSION);
      for (const [dep, spec] of Object.entries(pj.dependencies ?? {})) {
        if (dep.startsWith('@reika-ds/')) {
          expect(spec.startsWith('https://github.com/askreikaco/reika-ds/releases/download/v1.10.0/')).toBe(true);
        }
      }
    }
  });

  it('keeps the built payload inside the rewritten tarballs', () => {
    const list = execFileSync('tar', ['-tzf', join(out, 'reika-ds-react-1.10.0.tgz')], {
      encoding: 'utf8',
    });
    expect(list).toContain('package/dist/index.js');
    expect(list).toContain('package/dist/index.d.ts');
  });

  it('ships the web demo CSS and fonts it links, inside the web tarball', () => {
    const list = execFileSync('tar', ['-tzf', join(out, 'reika-ds-web-1.10.0.tgz')], {
      encoding: 'utf8',
    });
    for (const file of [
      'package/dist/web-components.html',
      'package/dist/rds-shell.js',
      'package/dist/tokens.css',
      'package/dist/reika-ds.min.css',
      'package/dist/fonts/fonts.css',
      'package/dist/fonts/IBMPlexSans-Regular.woff2',
    ]) {
      expect(list).toContain(file);
    }
  });

  it('SHA256SUMS lists all six tarballs with matching hashes', () => {
    const lines = readFileSync(join(out, 'SHA256SUMS'), 'utf8').trimEnd().split('\n');
    expect(lines).toHaveLength(6);
    const entries = lines.map((line) => {
      const [hash, name] = line.split('  ');
      return { hash, name };
    });
    expect(entries.map((e) => e.name)).toEqual(TARBALLS);
    for (const { hash, name } of entries) {
      const actual = createHash('sha256')
        .update(readFileSync(join(out, name)))
        .digest('hex');
      expect(hash).toBe(actual);
    }
  });
});

describe('tag guard', () => {
  it('compares the tag when the ref is a tag and it matches', () => {
    expect(() =>
      assertTagMatches('1.10.0', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.10.0' }),
    ).not.toThrow();
  });

  it('throws when a tag does not match the package version', () => {
    expect(() =>
      assertTagMatches('1.10.0', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v0.1.3' }),
    ).toThrow(/does not match package version v1.10.0/);
  });

  it('skips PR refs such as "20/merge"', () => {
    expect(() =>
      assertTagMatches('1.10.0', { GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: '20/merge' }),
    ).not.toThrow();
  });

  it('skips when no ref env is set (local runs)', () => {
    expect(() => assertTagMatches('1.10.0', {})).not.toThrow();
  });

  it('compares RELEASE_TAG on a branch run (manual dispatch)', () => {
    expect(() =>
      assertTagMatches('1.10.0', { RELEASE_TAG: 'v1.10.0', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'main' }),
    ).not.toThrow();
    expect(() =>
      assertTagMatches('1.10.0', { RELEASE_TAG: 'v0.1.3', GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'main' }),
    ).toThrow(/RELEASE_TAG v0.1.3 does not match package version v1.10.0/);
  });
});
