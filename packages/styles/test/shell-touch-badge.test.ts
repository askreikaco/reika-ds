import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Source checks for the app-shell rules (0.5.1): the 48px side-nav touch target, the badge placed outside the
// icon glyph, and the footer slot. Read from src so no build is needed.
const appShell = readFileSync(new URL('../src/components/_app-shell.scss', import.meta.url), 'utf8');

describe('app shell 0.5.1 rules', () => {
  it('side-nav links are at least the touch-target token (3rem = 48px)', () => {
    expect(appShell).toMatch(/\.rds-app-shell__sidenav \.rds-app-shell__side-link \{\s*min-block-size: tk\.\$touch-target;/);
  });

  it('the count badge sits at the icon top-end corner: above the icon and starting inside its end edge by a small token', () => {
    expect(appShell).toMatch(/&__icon-badge \{[^}]*inset-block-start: calc\(-1 \* sp\.\$spacing-03\);[^}]*inset-inline-start: calc\(100% - sp\.\$spacing-02\);/s);
  });

  it('the phone tab icon wrapper is sized to the icon, so the badge anchors to the glyph box', () => {
    expect(appShell).toMatch(/&__tab &__icon-wrap \{\s*inline-size: tk\.\$icon-md;\s*block-size: tk\.\$icon-md;/);
  });

  it('the footer slot block exists above the collapse row with a token border', () => {
    expect(appShell).toMatch(/&__side-footer \{[^}]*border-block-start: tk\.\$focus-ring-inner solid/s);
  });

  it('nav icons use the icon tokens (secondary, primary when current)', () => {
    expect(appShell).toMatch(/&__icon-wrap \{[^}]*color: var\(--cds-icon-secondary\)/s);
    expect(appShell).toMatch(/\.rds-app-shell__tab--current \.rds-app-shell__icon-wrap,\s*\.rds-app-shell__side-link\[aria-current='page'\] \.rds-app-shell__icon-wrap/);
  });

  it('the phone title is a shrinking middle item of the bar (1.0.2): never absolute, so it cannot sit under a slot', () => {
    const title = appShell.match(/&__title \{[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(title).not.toMatch(/position: absolute/);
    expect(title).toMatch(/flex: 1 1 0;\s*min-inline-size: 0;/);
    expect(title).toMatch(/text-overflow: ellipsis;/);
  });

  it('the header-end slot caps at half the bar on phone and its pill labels ellipsise', () => {
    expect(appShell).toMatch(/&__header-end \{[\s\S]*?@include bp\.breakpoint-down\(md\) \{\s*max-inline-size: 50%;/);
    expect(appShell).toMatch(/> \.rds-tag > span \{[^}]*text-overflow: ellipsis;/);
  });

  it('expanded side-nav icons take the icon tokens, primary when current', () => {
    expect(appShell).toMatch(/\.rds-app-shell__sidenav \.rds-app-shell__icon-wrap \{\s*color: var\(--cds-icon-secondary\);/);
    expect(appShell).toMatch(/\.rds-app-shell__sidenav \.rds-app-shell__side-link\[aria-current='page'\] \.rds-app-shell__icon-wrap \{\s*color: var\(--cds-icon-primary\);/);
  });
});
