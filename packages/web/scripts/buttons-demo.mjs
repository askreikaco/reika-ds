// Plain-HTML buttons demo: every Button kind and size, the brand and wide variants, and icon-only buttons with a count
// badge. Built to dist/web-buttons.html with the same CSS as the forms demo. Theme: <html data-theme="light|dark">.
import { button } from '../src/index.js';

const KINDS = ['primary', 'secondary', 'tertiary', 'ghost', 'danger', 'danger-tertiary', 'danger-ghost'];
const SIZES = ['sm', 'md', 'lg'];
const row = (label, html) => `<div class="btn-demo__cell"><span class="btn-demo__label">${label}</span>${html}</div>`;

export function renderButtonsDemo() {
  const kinds = SIZES.map((size) => `<section class="btn-demo__section"><h2 class="btn-demo__title">Kinds, size ${size}</h2><div class="btn-demo__grid">${
    KINDS.map((kind) => row(`${kind} ${size}`, button(`Example ${kind}`, { kind, size }))).join('')
  }</div></section>`).join('');
  const icons = `<section class="btn-demo__section"><h2 class="btn-demo__title">Icon only, with count badge</h2><div class="btn-demo__grid">${[
    row('icon only md, count 3', button('', { kind: 'ghost', size: 'md', iconOnly: true, label: 'Example search', icon: 'search', count: 3 })),
    row('icon only lg, count 3', button('', { kind: 'ghost', size: 'lg', iconOnly: true, label: 'Example search', icon: 'search', count: 3 })),
    row('icon only, count 0 (no badge)', button('', { kind: 'ghost', iconOnly: true, label: 'Example add', icon: 'add', count: 0 })),
    row('icon only, count 120 (99+)', button('', { kind: 'ghost', iconOnly: true, label: 'Example inbox', icon: 'search', count: 120 })),
  ].join('')}</div></section>`;
  const extras = `<section class="btn-demo__section"><h2 class="btn-demo__title">Brand, wide, loading</h2><div class="btn-demo__grid">${[
    row('brand primary (signed-out pages)', button('Example brand', { kind: 'primary', brand: true })),
    row('wide primary', button('Example wide', { kind: 'primary', wide: true })),
    row('loading', button('Example loading', { kind: 'primary', loading: true })),
  ].join('')}</div></section>`;
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>Buttons (plain HTML)</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<link rel="stylesheet" href="fonts/fonts.css">
<style>
  body { margin: 0; padding: 1rem; background: var(--cds-background); color: var(--cds-text-primary); font-family: var(--rk-font-sans); }
  .btn-demo__title { margin: 2rem 0 1rem; font-size: 1.125rem; font-weight: 600; }
  .btn-demo__grid { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
  .btn-demo__cell { display: flex; flex-direction: column; gap: 0.5rem; min-inline-size: 0; max-inline-size: 100%; inline-size: 14rem; }
  .btn-demo__label { color: var(--cds-text-secondary); font-size: 0.75rem; }
</style>
</head>
<body>
<main>
<h1 class="btn-demo__title">Buttons</h1>
${kinds}
${icons}
${extras}
</main>
</body>
</html>
`;
}
