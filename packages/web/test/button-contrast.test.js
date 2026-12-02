// Contrast of white button text on the primary and danger fills, in light (g10) and dark (g100), from resolved token
// values. The fills are Carbon's button tokens (--cds-button-*), so a theme change keeps the 4.5:1 minimum (WCAG AA).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const tokensCss = readFileSync(require.resolve('@reika-ds/tokens/dist/tokens.css'), 'utf8');
const webCss = readFileSync(new URL('../src/web.css', import.meta.url), 'utf8');
const stylesDir = new URL('../../styles/src/components/', import.meta.url);
const themeChoiceCss = readFileSync(new URL('_status-extras.scss', stylesDir), 'utf8');
const segmentedCss = readFileSync(new URL('_segmented-control.scss', stylesDir), 'utf8');
const ratingCss = readFileSync(new URL('_rating.scss', stylesDir), 'utf8');
const brandScss = readFileSync(new URL('_button.scss', stylesDir), 'utf8');

// Body of the first block that starts with `selector {` (the top-level block, not a nested rule).
function block(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block ${selector}`);
  const open = css.indexOf('{', start) + 1;
  return css.slice(open, css.indexOf('\n}', open));
}

// Resolves a --name in a block to its value; var() references are followed inside the same block.
function resolve(text, name) {
  const m = text.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`token --${name} not defined`);
  const v = m[1].trim();
  const ref = v.match(/^var\(--([\w-]+)\)$/);
  return ref ? resolve(text, ref[1]) : v;
}

function luminance(hex) {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const themes = {
  light: block(tokensCss, ':root'),
  dark: block(tokensCss, '[data-theme="dark"]'),
};

describe('button white-text contrast (WCAG AA 4.5:1), resolved token values', () => {
  for (const [theme, text] of Object.entries(themes)) {
    for (const [kind, token] of [['primary', 'cds-button-primary'], ['danger', 'cds-button-danger-primary']]) {
      it(`${theme}: ${kind} fill with white text is at least 4.5:1`, () => {
        const fill = resolve(text, token);
        const on = resolve(text, 'cds-text-on-color');
        expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contrast(fill, on)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it('the web kinds use the Carbon button tokens, not interactive or support colours', () => {
    expect(webCss).toMatch(/\.rds-btn--primary \{ background: var\(--cds-button-primary\)/);
    expect(webCss).toMatch(/\.rds-btn--danger \{ background: var\(--cds-button-danger-primary\)/);
    expect(webCss).toMatch(/\.rds-btn:disabled,[\s\S]*?background: var\(--cds-button-disabled\)/);
    const primaryLine = webCss.split('\n').find((l) => l.startsWith('.rds-btn--primary {'));
    expect(primaryLine).not.toMatch(/--cds-interactive|--cds-support-error/);
  });
});

// Brand (signed-out) primary: white text on the green rest, hover and active fills. Teal (#0097A7) is not used behind
// white text: it is about 3.5:1 against white, below AA.
describe('brand primary white-text contrast (WCAG AA 4.5:1), rest, hover and active', () => {
  const root = themes.light;
  for (const [state, token] of [['rest', 'rk-brand-green'], ['hover', 'rk-brand-green-hover'], ['active', 'rk-brand-green-active']]) {
    it(`brand ${state} fill with white text is at least 4.5:1`, () => {
      const fill = resolve(root, token);
      const on = resolve(root, 'rk-brand-white');
      expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
      expect(contrast(fill, on)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('web and styles use the green hover and active fills, not --rk-brand-teal', () => {
    expect(webCss).toMatch(/\.rds-btn--brand\.rds-btn--primary:hover \{ background: var\(--rk-brand-green-hover\)/);
    expect(webCss).toMatch(/\.rds-btn--brand\.rds-btn--primary:active:not\(:disabled\) \{ background: var\(--rk-brand-green-active\)/);
    expect(webCss).not.toMatch(/--rk-brand-teal/);
    expect(brandScss).not.toMatch(/--rk-brand-teal/);
  });
});

// Selected segments (ThemeChoice, SegmentedControl, RatingInput) sit on the button-primary fill, not the interactive
// colour: dark interactive (#4589ff) with white text is below 4.5:1. The fill follows the theme (tokens.css).
describe('selected segment white-text contrast (WCAG AA 4.5:1), button-primary fill', () => {
  for (const [theme, text] of Object.entries(themes)) {
    it(`${theme}: selected segment fill with white text is at least 4.5:1`, () => {
      const fill = resolve(text, 'cds-button-primary');
      const on = resolve(text, 'cds-text-on-color');
      expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
      expect(contrast(fill, on)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('the selected rules use --cds-button-primary and no longer --cds-interactive', () => {
    expect(themeChoiceCss).toMatch(/checked \+ \.rds-theme-choice__label \{\s*background: var\(--cds-button-primary\)/);
    expect(themeChoiceCss).toMatch(/checked \+ \.rds-theme-choice__label:hover \{\s*background: var\(--cds-button-primary\)/);
    expect(webCss).toMatch(/\.rds-theme-choice__input:checked \+ \.rds-theme-choice__label \{ background: var\(--cds-button-primary\)/);
    expect(segmentedCss).toMatch(/&:has\(input:checked\) \{\s*background: var\(--cds-button-primary\)/);
    expect(ratingCss).toMatch(/rds-rating-input__segment:has\(\.rds-rating-input__input:checked\) \{\s*background: var\(--cds-button-primary\)/);
    for (const css of [themeChoiceCss, segmentedCss, ratingCss, webCss]) {
      expect(css).not.toMatch(/checked[^{]*\{\s*background: var\(--cds-interactive\)/);
    }
  });
});

// File upload "Choose files" (1.0.3): white text on the DS primary fill, in its rest, hover and active states.
const fileUploadCss = readFileSync(new URL('_file-upload.scss', stylesDir), 'utf8');
describe('file upload browse button: white text on the primary button fill (WCAG AA 4.5:1)', () => {
  it('the browse fill is the primary button token, not --cds-interactive', () => {
    expect(fileUploadCss).toMatch(/&__browse \{[^}]*background: var\(--cds-button-primary\);/s);
  });
  for (const [theme, text] of Object.entries(themes)) {
    for (const token of ['cds-button-primary', 'cds-button-primary-hover', 'cds-button-primary-active']) {
      it(`${theme}: ${token} with white text is at least 4.5:1`, () => {
        const fill = resolve(text, token);
        expect(fill).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contrast(fill, resolve(text, 'cds-text-on-color'))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
