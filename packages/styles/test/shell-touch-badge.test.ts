import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Source checks for the app-shell rules (0.5.1): the 48px side-nav touch target, the badge placed outside the
// icon glyph, and the footer slot. Read from src so no build is needed.
const appShell = readFileSync(new URL('../src/components/_app-shell.scss', import.meta.url), 'utf8');

describe('app shell 0.5.1 rules', () => {
  it('side-nav links are at least the touch-target token (3rem = 48px)', () => {
    expect(appShell).toMatch(/\.rds-app-shell__sidenav \.rds-app-shell__side-link \{\s*min-block-size: tk\.\$touch-target;/);
  });

  it('the count badge sits at the icon top-end corner, offset outward by a spacing token', () => {
    expect(appShell).toMatch(/&__icon-badge \{[^}]*inset-block-start: calc\(-1 \* sp\.\$spacing-05\);[^}]*inset-inline-end: calc\(-1 \* sp\.\$spacing-05\);/s);
  });

  it('the footer slot block exists above the collapse row with a token border', () => {
    expect(appShell).toMatch(/&__side-footer \{[^}]*border-block-start: tk\.\$focus-ring-inner solid/s);
  });

  it('nav icons use the icon tokens (secondary, primary when current)', () => {
    expect(appShell).toMatch(/&__icon-wrap \{[^}]*color: var\(--cds-icon-secondary\)/s);
    expect(appShell).toMatch(/\.rds-app-shell__tab--current \.rds-app-shell__icon-wrap,\s*\.rds-app-shell__side-link\[aria-current='page'\] \.rds-app-shell__icon-wrap/);
  });
});
