// React dismissible tag: the close control is 16px with a centred 44px ::before (styles/src/components/_status-tag.scss).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const scss = readFileSync(new URL('../src/components/_status-tag.scss', import.meta.url), 'utf8');

describe('dismissible StatusTag touch target', () => {
  it('the Carbon close control is 16px and has a centred 44px ::before', () => {
    expect(scss).toMatch(/\.rds-status-tag \.cds--tag__close-icon \{[^}]*inline-size: sp\.\$spacing-05/);
    expect(scss).toMatch(/\.rds-status-tag \.cds--tag__close-icon::before \{[^}]*inline-size: var\(--rk-touch-min\)/);
    expect(scss).toMatch(/\.rds-status-tag \.cds--tag__close-icon::before \{[^}]*margin: calc\(var\(--rk-touch-min\) \/ -2\)/);
  });

  it('a tag with a close control is overflow visible so the target is not clipped', () => {
    expect(scss).toMatch(/\.rds-status-tag:has\(\.cds--tag__close-icon\) \{\s*overflow: visible;/);
  });
});
