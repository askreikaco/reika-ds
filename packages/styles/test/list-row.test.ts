import { describe, expect, it } from 'vitest';
import { distCss, ruleDeclarations } from './helpers';

// ListRow: an empty leading slot must take no space, so a row without an icon has no gap before its title.
describe('ListRow leading slot', () => {
  it('an empty leading slot is hidden (no width, no row gap)', () => {
    const rule = ruleDeclarations(distCss(), 'rds-list-row__leading:empty');
    expect(rule['display']).toBe('none');
  });
});

// ListRow start inset: one source only. Carbon's contained-list content padding (1rem) is the inset;
// the row, the group header and the disclosure panel must not add their own inline padding on top of it.
describe('ListRow start inset', () => {
  const css = distCss();

  it('the row itself has no inline padding (no second inset source)', () => {
    const rule = ruleDeclarations(css, 'rds-list-row');
    expect(rule['padding-inline']).toBeUndefined();
    expect(rule['padding-inline-start']).toBeUndefined();
    expect(rule['padding-inline-end']).toBeUndefined();
    expect(rule['padding']).toBeUndefined();
  });

  it('the group header toggle has no inline padding', () => {
    expect(ruleDeclarations(css, 'rds-list-row__group-toggle')['padding-inline']).toBe('0');
  });

  it('the disclosure panel has no inline padding (aligns with the summary)', () => {
    const parts = ruleDeclarations(css, 'rds-list-row__more')['padding']?.split(/\s+/) ?? [];
    expect(parts).toHaveLength(3);
    expect(parts[1]).toBe('0');
    expect(parts[3]).toBeUndefined();
  });
});
