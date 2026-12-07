// Build: copy src/*.js + web.css to dist/ (no bundling: plain ES modules for build-free apps) and render
// dist/catalog.html, a static page with every component x variant in light and dark (the review surface), and
// dist/web-components.html, the app shell demo. The shell CSS and fonts are copied from @reika-ds/styles.
// Usage: node scripts/build.mjs [outDir]. Output is deterministic.
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderCatalog } from './catalog.mjs';
import { renderShellCatalog } from './shell-catalog.mjs';
import { renderDisplayDemo } from './display-demo.mjs';
import { renderFormsDemo } from './forms-demo.mjs';
import { renderShell2Demo, renderShell2NoJs } from './shell2-demo.mjs';
import { renderExtrasDemo } from './extras-demo.mjs';
import { renderButtonsDemo } from './buttons-demo.mjs';
import { renderCspDemo } from './csp-demo.mjs';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function build(out = join(root, 'dist')) {
  await mkdir(out, { recursive: true });
  for (const f of (await readdir(join(root, 'src'))).sort()) {
    if (f.endsWith('.js') || f.endsWith('.css')) await copyFile(join(root, 'src', f), join(out, f));
  }
  // dist/web.css is the one stylesheet a plain-HTML page loads for these components: web-container.css (the container
  // breakpoints of the DataTable phone cards, stat grid and card grid) is folded in, so a page cannot miss it.
  // web-container.css is still copied beside it for pages that already link it.
  const webCss = await readFile(join(root, 'src', 'web.css'), 'utf8');
  const containerCss = await readFile(join(root, 'src', 'web-container.css'), 'utf8');
  await writeFile(join(out, 'web.css'), `${webCss}\n${containerCss}`);
  // tokens.css travels with the catalogue so dist/catalog.html opens on its own.
  const tokensCss = require.resolve('@reika-ds/tokens/dist/tokens.css');
  await copyFile(tokensCss, join(out, 'tokens.css'));
  await writeFile(join(out, 'catalog.html'), await renderCatalog());
  // Offline app shell: the CSS and its self-hosted fonts sit beside rds-shell.js (see README "Web components").
  // The shell markup is Carbon's (cds--header, cds--side-nav, cds--tag, cds--modal, the base reset and body font),
  // so the bundle is Carbon's full CSS, as the React catalog loads it, then the reika-ds styles. Carbon's
  // @font-face rules point at a CDN; the fonts/ folder provides the same families offline, so they are dropped.
  const stylesDir = dirname(require.resolve('@reika-ds/styles/package.json'));
  const carbonCss = await readFile(require.resolve('@carbon/styles/css/styles.min.css', { paths: [stylesDir] }), 'utf8');
  const reikaCss = await readFile(join(stylesDir, 'dist', 'reika-ds.min.css'), 'utf8');
  const offlineCarbon = carbonCss.replace(/@font-face\{[^}]*\}/g, '');
  await writeFile(join(out, 'reika-ds.min.css'), `${offlineCarbon}\n${reikaCss}`);
  await mkdir(join(out, 'fonts'), { recursive: true });
  for (const f of (await readdir(join(stylesDir, 'fonts'))).sort()) {
    if (f.endsWith('.woff2') || f === 'fonts.css' || f === 'LICENSE-OFL.txt') await copyFile(join(stylesDir, 'fonts', f), join(out, 'fonts', f));
  }
  await writeFile(join(out, 'web-components.html'), renderShellCatalog());
  await writeFile(join(out, 'display-demo.html'), renderDisplayDemo());
  await writeFile(join(out, 'web-forms.html'), renderFormsDemo());
  // Shell part 2 demo (1.0): the page and the REIKA logos it shows (light for light backgrounds, dark for dark).
  await writeFile(join(out, 'web-shell2.html'), renderShell2Demo());
  await writeFile(join(out, 'web-shell2-nojs.html'), renderShell2NoJs());
  await mkdir(join(out, 'brand'), { recursive: true });
  const brandDir = join(root, '..', 'assets', 'brand');
  for (const f of ['reika-logo-light.png', 'reika-logo-dark.png']) await copyFile(join(brandDir, f), join(out, 'brand', f));
  await writeFile(join(out, 'web-extras.html'), renderExtrasDemo());
  await writeFile(join(out, 'web-buttons.html'), renderButtonsDemo());
  await writeFile(join(out, 'web-csp.html'), renderCspDemo());
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const out = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`web: wrote ${out}`);
}

