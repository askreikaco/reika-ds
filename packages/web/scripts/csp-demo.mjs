// Strict-CSP demo: the same documented files as the other plain-HTML pages, served with
// Content-Security-Policy: default-src 'self'; style-src 'self' (a meta tag here; a server header works the same).
// No inline <style>, no style="" attribute and no inline script anywhere in the page or the helpers' output.
import { avatar, cardGrid, meter, raw, segmentBar, stat, statGrid } from '../src/index.js';

const section = (title, body) => `<section class="csp-demo__section"><h2 class="csp-demo__title">${title}</h2>${body}</section>`;

export function renderCspDemo() {
  const body = [
    section('Meter (native progress, count and percent)', [
      meter({ value: 3, max: 5, label: 'Example meter, 3 of 5' }),
      meter({ value: 0, max: 10, label: 'Example meter, empty' }),
      meter({ value: 10, max: 10, label: 'Example meter, full' }),
    ].join('<div class="csp-demo__gap"></div>')),
    section('Segment bar (SVG rectangles)', segmentBar({ label: 'Example split', segments: [{ label: 'Yes', value: 6, tone: 'yes' }, { label: 'Pending', value: 3, tone: 'pending' }, { label: 'No', value: 1, tone: 'no' }] })),
    section('Stat grid: 2, 3 and 4 columns', [2, 3, 4].map((cols) => statGrid(
      [1, 2, 3, 4].map((n) => stat({ label: `Example ${n}`, value: String(n * 100) })),
      { cols, label: `Example grid, ${cols} columns` },
    )).join('<div class="csp-demo__gap"></div>')),
    section('Avatars (fixed colour per name)', `<div class="csp-demo__row">${['Nguyễn Hương Giang', 'Trần Văn Bình', 'Lê Thị Cúc', 'Phạm An', 'Hoàng Minh', 'Võ Thảo'].map((n) => avatar(n, { size: 'lg' })).join('')}</div>`),
    section('Card grid: 3 columns from lg, 2 from md, 1 on phone', cardGrid(
      ['Example card one', 'Example card two', 'Example card three'].map((t) => raw(`<section class="csp-demo__card"><p>${t}</p></section>`)),
      { cols: 3, label: 'Example cards' },
    )),
  ].join('');
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self'">
<link rel="icon" type="image/png" href="brand/reika-logo-light.png">
<title>Strict CSP demo</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="reika-ds.min.css">
<link rel="stylesheet" href="web.css">
<link rel="stylesheet" href="fonts/fonts.css">
</head>
<body class="csp-demo">
<main class="csp-demo__main">
<h1 class="csp-demo__title">Strict CSP: no inline style</h1>
${body}
</main>
</body>
</html>
`;
}
