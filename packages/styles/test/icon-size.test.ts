import { describe, expect, it } from 'vitest';
import { distCss } from './helpers';

// Every 48px icon-only button holds a 24px icon: the REIKA button and the list row.
describe('icon size', () => {
  it.each(['.rds-btn--icon.rds-btn--lg .rds-btn__icon', '.rds-toolbar__main .cds--btn--icon-only svg'])('%s is 24px', (selector) => {
    const css = distCss();
    const start = css.lastIndexOf(selector);
    expect(start).toBeGreaterThan(-1);
    const rule = css.slice(css.indexOf('{', start), css.indexOf('}', start));
    expect(rule).toContain('inline-size: var(--rk-icon-alone)');
    expect(rule).toContain('block-size: var(--rk-icon-alone)');
  });
});
