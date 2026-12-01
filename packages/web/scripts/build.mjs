// Build: copy src/*.js + web.css to dist/ (no bundling: plain ES modules for build-free apps) and render
// dist/catalog.html, a static page with every component x variant in light and dark (the review surface), and
// dist/web-components.html, the app shell demo. The shell CSS and fonts are copied from @reika-ds/styles.
// Usage: node scripts/build.mjs [outDir]. Output is deterministic.
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderCatalog } from './catalog.mjs';
import { renderShellCatalog } from './shell-catalog.mjs';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function build(out = join(root, 'dist')) {
  await mkdir(out, { recursive: true });
  for (const f of (await readdir(join(root, 'src'))).sort()) {
    if (f.endsWith('.js') || f.endsWith('.css')) await copyFile(join(root, 'src', f), join(out, f));
  }
  // tokens.css travels with the catalogue so dist/catalog.html opens on its own.
  const tokensCss = require.resolve('@reika-ds/tokens/dist/tokens.css');
  await copyFile(tokensCss, join(out, 'tokens.css'));
  await writeFile(join(out, 'catalog.html'), await renderCatalog());
  // Offline app shell: the styles CSS and its self-hosted fonts sit beside rds-shell.js (see README "Web components").
  const stylesDir = dirname(require.resolve('@reika-ds/styles/package.json'));
  await copyFile(join(stylesDir, 'dist', 'reika-ds.min.css'), join(out, 'reika-ds.min.css'));
  await mkdir(join(out, 'fonts'), { recursive: true });
  for (const f of (await readdir(join(stylesDir, 'fonts'))).sort()) {
    if (f.endsWith('.woff2') || f === 'fonts.css' || f === 'LICENSE-OFL.txt') await copyFile(join(stylesDir, 'fonts', f), join(out, 'fonts', f));
  }
  await writeFile(join(out, 'web-components.html'), renderShellCatalog());
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`web: wrote ${out}`);
}

