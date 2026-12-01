// Build @reika-ds/assets: curated IBM Carbon icons and pictograms, recoloured from brand tokens.
// Output: icons/{svg,png}/<variant>/<name>.{svg,png}, pictograms/{svg,png}/<variant>/<name>.{svg,png}, manifest.json.
// Usage: node scripts/build.mjs            (write the outputs into the package)
//        node scripts/build.mjs --check    (build into a temp dir; exit 1 unless committed outputs match byte for byte)
// Output is deterministic: sorted entries, no timestamps.
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(pkgRoot, '..', '..');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

const pkg = readJson(join(pkgRoot, 'package.json'));
const curated = readJson(join(pkgRoot, 'src', 'curated.json'));
const variants = readJson(join(pkgRoot, 'variants.json'));
const tokens = readJson(join(repoRoot, 'packages', 'tokens', 'src', 'tokens.json'));

const HEX = /^#[0-9a-f]{6}$/i;
const BASE_URL = 'https://raw.githubusercontent.com/askreikaco/reika-ds/main/packages/assets/';
const SIZES = { icons: 256, pictograms: 512 };
const SOURCES = {
  icons: { pkg: '@carbon/icons', dir: 'svg/32' },
  pictograms: { pkg: '@carbon/pictograms', dir: 'svg' },
};
const VARIANT_NAMES = Object.keys(variants).sort();
const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

// Pinned source packages must be the installed versions.
function sourceDir(kind) {
  const name = SOURCES[kind].pkg;
  const pinned = pkg.devDependencies[name];
  const dir = dirname(require.resolve(`${name}/package.json`));
  const installed = readJson(join(dir, 'package.json')).version;
  if (!pinned || installed !== pinned) throw new Error(`build: ${name} installed ${installed}, pinned ${pinned}`);
  return { dir, version: pinned };
}

// Hex for a variant comes only from the tokens file (brand.<name>).
export function resolveToken(path) {
  const [group, name] = path.split('.');
  const hex = tokens[group]?.[name];
  if (typeof hex !== 'string' || !HEX.test(hex)) throw new Error(`build: token ${path} is not a hex colour`);
  return hex;
}

// Recolour: one fill on the root <svg>; every other fill attribute is removed except fill="none"; <title> dropped.
export function recolour(svg, hex) {
  if (/<style\b|\sstyle="/.test(svg)) throw new Error('build: source uses <style> or style=, not supported');
  let out = svg.replace(/<title\b[^>]*>[\s\S]*?<\/title>/g, '');
  out = out.replace(/\sfill="([^"]*)"/g, (m, v) => (v === 'none' ? m : ''));
  out = out.replace(/<svg\b([^>]*?)(\/?)>/, (m, attrs, slash) => `<svg${attrs} fill="${hex}"${slash}>`);
  const stray = [...out.matchAll(/\sfill="([^"]*)"/g)].filter((m) => m[1] !== 'none' && m[1] !== hex);
  if (stray.length) throw new Error('build: fill attribute left after recolour');
  if (!/<svg\b[^>]*\sviewBox="/.test(out)) throw new Error('build: source has no viewBox');
  return out;
}

function renderPng(svg, width) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}

// Writes every generated file under outRoot: icons/, pictograms/, manifest.json.
function generate(outRoot) {
  const manifest = {
    version: pkg.version,
    source: {
      icons: `${SOURCES.icons.pkg}@${sourceDir('icons').version}`,
      pictograms: `${SOURCES.pictograms.pkg}@${sourceDir('pictograms').version}`,
    },
    variants: Object.fromEntries(
      VARIANT_NAMES.map((v) => [v, { token: variants[v].token, hex: resolveToken(variants[v].token), use: variants[v].use }]),
    ),
    icons: [],
    pictograms: [],
  };

  for (const kind of ['icons', 'pictograms']) {
    const { dir } = sourceDir(kind);
    const entries = [...curated[kind]].sort(byName);
    for (const entry of entries) {
      const src = readFileSync(join(dir, SOURCES[kind].dir, `${entry.name}.svg`), 'utf8');
      const urls = {};
      for (const v of VARIANT_NAMES) {
        const hex = resolveToken(variants[v].token);
        const svg = recolour(src, hex);
        const svgRel = join(kind, 'svg', v, `${entry.name}.svg`);
        const pngRel = join(kind, 'png', v, `${entry.name}.png`);
        mkdirSync(join(outRoot, kind, 'svg', v), { recursive: true });
        mkdirSync(join(outRoot, kind, 'png', v), { recursive: true });
        writeFileSync(join(outRoot, svgRel), svg);
        writeFileSync(join(outRoot, pngRel), renderPng(svg, SIZES[kind]));
        urls[v] = { svg_url: BASE_URL + svgRel.split('\\').join('/'), png_url: BASE_URL + pngRel.split('\\').join('/') };
      }
      manifest[kind].push({ name: entry.name, category: entry.category, tags: entry.tags, variants: urls });
    }
  }
  writeFileSync(join(outRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

const GENERATED = ['icons', 'pictograms', 'manifest.json'];

// Every file under the generated paths, keyed by path relative to the package root.
function collect(root) {
  const files = new Map();
  const walk = (p) => {
    if (statSync(p).isDirectory()) {
      for (const child of readdirSync(p).sort()) walk(join(p, child));
    } else {
      files.set(relative(root, p).split('\\').join('/'), readFileSync(p));
    }
  };
  for (const g of GENERATED) {
    try {
      walk(join(root, g));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
  return files;
}

function check() {
  const tmp = mkdtempSync(join(tmpdir(), 'rk-assets-check-'));
  try {
    generate(tmp);
    const want = collect(tmp);
    const have = collect(pkgRoot);
    const problems = [];
    for (const [path, bytes] of want) {
      if (!have.has(path)) problems.push(`missing ${path}`);
      else if (!have.get(path).equals(bytes)) problems.push(`differs ${path}`);
    }
    for (const path of have.keys()) if (!want.has(path)) problems.push(`unexpected ${path}`);
    if (problems.length) {
      console.error(`assets: ${problems.length} mismatch(es); run npm run assets:build and commit:`);
      for (const p of problems.slice(0, 50)) console.error(`  ${p}`);
      process.exitCode = 1;
    } else {
      console.log(`assets: ${want.size} files match`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    check();
  } else {
    for (const g of GENERATED) rmSync(join(pkgRoot, g), { recursive: true, force: true });
    generate(pkgRoot);
    console.log(`assets: wrote ${curated.icons.length} icons, ${curated.pictograms.length} pictograms to ${pkgRoot}`);
  }
}
