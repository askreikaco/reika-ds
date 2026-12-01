import { describe, expect, it } from 'vitest';
import { distCss, ruleDeclarations } from './helpers';

// The AppShell overrides that make the rail and the header actions match the web shell.
describe('AppShell overrides', () => {
  it('keeps a rail on screen: Carbon collapsed is overridden to the sidenav-rail width, no transform', () => {
    const css = distCss();
    const rule = ruleDeclarations(css, 'rds-app-shell__sidenav--rail.cds--side-nav--collapsed');
    expect(rule['inline-size']).toBe('3rem');
    expect(rule['transform']).toBe('none');
  });

  it('centres header actions vertically and insets them from the right edge', () => {
    const css = distCss();
    const rule = ruleDeclarations(css, 'rds-app-shell__header-end');
    expect(rule['align-items']).toBe('center');
    expect(rule['padding-inline-end']).toBe('1rem');
  });
});
