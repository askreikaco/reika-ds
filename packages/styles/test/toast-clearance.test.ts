// Toast clearance (1.0.2): the region sits above the phone bottom tab bar. React ToastProvider and web toast() share
// these rules (.rds-toast-region), so this reads the source; the browser check is in packages/web/test.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const scss = readFileSync(new URL('../src/components/_toast.scss', import.meta.url), 'utf8');
const bar = readFileSync(new URL('../src/_bottom-bar.scss', import.meta.url), 'utf8');

describe('toast region clears the phone bottom bar', () => {
  it('the region bottom is the bar height (--rk-bottom-nav-h) plus the floating Add button and 1rem, with the safe area as the fallback', () => {
    expect(scss).toMatch(/\.rds-toast-region \{[^}]*inset-block-end: calc\(var\(--rk-bottom-nav-h, env\(safe-area-inset-bottom, 0px\)\) \+ var\(--rk-add-h, 0px\) \+ 1rem\)/);
  });

  it('below 42rem, a page with a bottom bar sets --rk-bottom-nav-h to the row height plus the safe area (full bundle)', () => {
    expect(bar).toMatch(/@media \(max-width: 41\.99rem\) \{\s*:root:has\(\.rds-app-shell__tabbar:not\(\[hidden\]\), rds-bottom-nav\) \{\s*--rk-bottom-nav-h: calc\(var\(--rk-row-h\) \+ env\(safe-area-inset-bottom, 0px\)\);/);
  });
});
