import { describe, expect, it } from 'vitest';
import { distCss } from './helpers';

// Every 48px icon-only button holds a 24px icon: the REIKA button, IconButton, the list row and the app bar.
describe('icon size', () => {
  it.each([
    '.rds-btn--icon.rds-btn--lg .rds-btn__icon',
    '.rds-icon-button.cds--btn--lg svg',
    '.rds-toolbar__main .cds--btn--icon-only svg',
    '.rds-app-shell__back svg',
    '.rds-app-shell__header-end .cds--header__action svg',
  ])('%s is 24px', (selector) => {
    const css = distCss();
    const start = css.lastIndexOf(selector);
    expect(start).toBeGreaterThan(-1);
    const rule = css.slice(css.indexOf('{', start), css.indexOf('}', start));
    expect(rule).toContain('inline-size: var(--rk-icon-alone)');
    expect(rule).toContain('block-size: var(--rk-icon-alone)');
  });

  it('the plus in the floating Add button is 32px', () => {
    expect(distCss()).toMatch(/\.rds-add--float \.rds-add__button svg \{\s*inline-size: var\(--rk-icon-float\);\s*block-size: var\(--rk-icon-float\)/);
  });
});
