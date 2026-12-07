// Plain-HTML extras demo: pictograms, kanban, rating, redacted text and thumbnails (src/extras.js and src/web.css).
// Built to dist/web-extras.html. Theme: <html data-theme="light|dark"> (the CSS follows it).
import { kanban, pictogram, ratingBars, ratingInput, redactedText, scoreBadge, thumbGrid } from '../src/index.js';

const section = (title, body) => `<section class="extras-demo__section"><h2 class="extras-demo__title">${title}</h2>${body}</section>`;
const cell = (label, html) => `<div class="extras-demo__cell"><span class="extras-demo__cell-label">${label}</span>${html}</div>`;

// Local, offline images: small coloured squares as data URIs.
const swatch = (hue, letter) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="hsl(${hue} 45% 50%)"/><text x="80" y="98" font-size="56" text-anchor="middle" fill="#fff" font-family="sans-serif">${letter}</text></svg>`)}`;
const images = [
  { src: swatch(200, 'A'), alt: 'Example image A' },
  { src: swatch(20, 'B'), alt: 'Example image B' },
  { src: swatch(120, 'C'), alt: 'Example image C' },
  { src: swatch(280, 'D'), alt: 'Example image D' },
];

const criteria = [
  { id: 'fit', label: 'Example fit', value: 4 },
  { id: 'speed', label: 'Example speed with a longer label that wraps on a phone', value: 2 },
  { id: 'care', label: 'Example care', value: 5 },
];

export function renderExtrasDemo() {
  const body = [
    section('Pictograms', `<div class="extras-demo__row">${cell('passkey', pictogram('passkey'))}${cell('authenticator', pictogram('authenticator'))}${cell('email code', pictogram('email-code', { label: 'Example email code' }))}</div>`),
    section('Kanban (move menu needs no JS)', kanban({
      label: 'Example board',
      columns: [
        { id: 'todo', title: 'Example to do', cards: [{ id: 'c1', title: 'Example card one', meta: 'Example meta' }, { id: 'c2', title: 'Example card two' }] },
        { id: 'doing', title: 'Example doing', cards: [{ id: 'c3', title: 'Example card three', meta: 'Example meta' }] },
        { id: 'done', title: 'Example done', cards: [] },
      ],
      moveHref: (card, from, to) => `#${card.id}-${from}-${to}`,
    })),
    section('Rating', `<div class="extras-demo__row">${cell('bars', ratingBars({ label: 'Example ratings', criteria }))}${cell('overall score', scoreBadge({ score: 3.7, label: 'Overall' }))}${cell('segmented input', ratingInput({ name: 'rate', label: 'Example rating', criteria: criteria.slice(0, 2), value: { fit: 4 } }))}</div>`),
    section('Redacted text', `<div class="extras-demo__row">${cell('inline', `<p>Example balance: ${redactedText()}</p>`)}${cell('Vietnamese, short placeholder', `<p>${redactedText({ label: 'Đã ẩn vì quyền riêng tư và bảo mật dữ liệu cá nhân', placeholder: 'Đã ẩn' })}</p>`)}</div>${redactedText({ block: true })}`),
    section('Thumbnails', thumbGrid({ images, label: 'Example gallery' })),
  ].join('');

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>Extras (plain HTML)</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="fonts/fonts.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<style>
  body { margin: 0; padding: 1rem; background: var(--cds-background); color: var(--cds-text-primary); font-family: var(--rk-font-sans); }
  .extras-demo__title { margin: 2rem 0 1rem; font-size: 1.125rem; font-weight: 600; }
  .extras-demo__row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
  .extras-demo__cell { display: flex; flex-direction: column; gap: 0.5rem; min-inline-size: 0; max-inline-size: 100%; inline-size: 18rem; }
  .extras-demo__cell-label { color: var(--cds-text-secondary); font-size: 0.75rem; }
  .extras-demo .rds-kanban { max-inline-size: 100%; }
  .extras-demo__section > .rds-thumb-grid { max-inline-size: 40rem; }
</style>
</head>
<body>
<main class="extras-demo">
<h1>Extras, plain HTML</h1>
${body}
</main>
</body>
</html>
`;
}
