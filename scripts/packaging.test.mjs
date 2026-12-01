// Packaging gate: pack every package, install the tarballs into a fresh consumer with plain npm
// (no --legacy-peer-deps) next to react@19 and react-dom@19, then import the packages as Node ESM.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES = ['assets', 'data', 'react', 'styles', 'tokens', 'web'];
// Build order: styles and web read tokens/dist (and styles/dist) when they build.
const BUILD_ORDER = ['tokens', 'styles', 'data', 'react', 'web'];
const VERSION = JSON.parse(readFileSync(join(ROOT, 'packages', 'data', 'package.json'), 'utf8')).version;

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

let consumer;
let tarballs = {};

beforeAll(() => {
  for (const p of BUILD_ORDER) run('npm', ['run', 'build', '-w', `@reika-ds/${p}`], ROOT);

  const work = mkdtempSync(join(tmpdir(), 'reika-ds-packaging-'));
  const packDir = join(work, 'tarballs');
  mkdirSync(packDir);
  for (const p of PACKAGES) {
    const [{ filename }] = JSON.parse(
      run('npm', ['pack', '--json', '--pack-destination', packDir], join(ROOT, 'packages', p)),
    );
    tarballs[`@reika-ds/${p}`] = join(packDir, filename);
  }

  // Internal deps resolve to the tarballs just packed (the registry has no 0.5.x for this check).
  const fileSpecs = Object.fromEntries(Object.entries(tarballs).map(([name, file]) => [name, `file:${file}`]));
  consumer = join(work, 'consumer');
  mkdirSync(consumer);
  writeFileSync(
    join(consumer, 'package.json'),
    JSON.stringify(
      {
        name: 'packaging-consumer',
        private: true,
        type: 'module',
        dependencies: { ...fileSpecs, react: '19', 'react-dom': '19' },
        overrides: fileSpecs,
      },
      null,
      2,
    ),
  );
  run('npm', ['install', '--no-audit', '--no-fund'], consumer);
}, 900_000);

const installedVersion = (name) =>
  JSON.parse(readFileSync(join(consumer, 'node_modules', ...name.split('/'), 'package.json'), 'utf8')).version;

describe('packaging', () => {
  it('packs every package into a tarball named for the release version', () => {
    for (const p of PACKAGES) {
      expect(existsSync(tarballs[`@reika-ds/${p}`])).toBe(true);
      expect(tarballs[`@reika-ds/${p}`]).toMatch(new RegExp(`${p}-${VERSION.replace(/\./g, '\\.')}\\.tgz$`));
    }
  });

  it('installs with plain npm alongside React 19', () => {
    expect(installedVersion('react').startsWith('19.')).toBe(true);
    expect(installedVersion('react-dom').startsWith('19.')).toBe(true);
    for (const name of Object.keys(tarballs)) expect(installedVersion(name)).toBe(VERSION);
  });

  it('imports @reika-ds/data and @reika-ds/tokens as ESM in Node', () => {
    const code =
      "import('@reika-ds/data')" +
      ".then((m) => { if (typeof m.createStore !== 'function') throw new Error('createStore missing'); })" +
      ".then(() => import('@reika-ds/tokens'))" +
      ".then((t) => { if (!t.default || !t.default.reika) throw new Error('tokens missing'); })";
    expect(() => run('node', ['-e', code], consumer)).not.toThrow();
  });

  it('imports @reika-ds/react as ESM in Node with React 19', () => {
    const code = "import('@reika-ds/react').then((m) => { if (!m.StatusTag) throw new Error('StatusTag missing'); })";
    expect(() => run('node', ['-e', code], consumer)).not.toThrow();
  });
});
