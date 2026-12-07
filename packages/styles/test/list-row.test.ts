import { describe, expect, it } from 'vitest';
import { distCss, ruleDeclarations } from './helpers';

// ListRow: an empty leading slot must take no space, so a row without an icon has no gap before its title.
describe('ListRow leading slot', () => {
  it('an empty leading slot is hidden (no width, no row gap)', () => {
    const rule = ruleDeclarations(distCss(), 'rds-list-row__leading:empty');
    expect(rule['display']).toBe('none');
  });
});
