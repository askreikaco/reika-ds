// Tag touch targets: the visual height is 24px (md) and the remove or toggle control's 44px hit area is a centred
// ::before, not padding or min-height. A jsdom test cannot lay out, so this reads the rules (the Playwright check in
// the review measures the computed sizes).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/web.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector) => {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : null;
};

describe('tag touch targets (web)', () => {
  it('a md tag is 24px (sp-06), a sm tag 18px (sp-05) with spacing-token padding', () => {
    expect(rule('.rds-tag--md')).toMatch(/min-block-size:\s*var\(--rk-sp-06\)/);
    expect(rule('.rds-tag--sm')).toMatch(/min-block-size:\s*var\(--rk-sp-05\)/);
    expect(rule('.rds-tag--sm')).toMatch(/padding-inline:\s*var\(--rk-sp-03\)/);
  });

  it('the remove control is 16px visually (sp-05), not 44px', () => {
    const r = rule('.rds-tag__remove');
    expect(r).toMatch(/inline-size:\s*var\(--rk-sp-05\)/);
    expect(r).toMatch(/block-size:\s*var\(--rk-sp-05\)/);
    expect(r).toMatch(/position:\s*relative/);
    expect(r).not.toMatch(/min-block-size|padding:\s*[^0\s;]/);
  });

  it('the 44px hit area is a centred ::before on the remove control and the toggle chip', () => {
    const before = css.match(/\.rds-tag--button::before,\s*\.rds-tag__remove::before\s*\{([^}]*)\}/);
    expect(before).not.toBeNull();
    expect(before[1]).toMatch(/position:\s*absolute/);
    expect(before[1]).toMatch(/inline-size:\s*var\(--rk-touch-min\)/);
    expect(before[1]).toMatch(/block-size:\s*var\(--rk-touch-min\)/);
    expect(before[1]).toMatch(/inset-block-start:\s*50%/);
    expect(before[1]).toMatch(/inset-inline-start:\s*50%/);
    expect(before[1]).toMatch(/margin:\s*calc\(var\(--rk-touch-min\) \/ -2\)/);
  });

  it('removable and toggle tags are overflow visible (the hit area is not clipped) and positioned', () => {
    expect(rule('.rds-tag--removable')).toMatch(/overflow:\s*visible/);
    expect(rule('.rds-tag--removable')).toMatch(/position:\s*relative/);
    expect(rule('.rds-tag--button')).toMatch(/overflow:\s*visible/);
    expect(rule('.rds-tag--button')).toMatch(/min-block-size:\s*var\(--rk-sp-06\)/);
  });
});
