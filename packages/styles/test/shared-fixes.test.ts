import { describe, expect, it } from 'vitest';
import { distCss } from './helpers';

// Declarations of the first rule with exactly this selector, at any nesting level.
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${escaped} \\{([^}]*)\\}`).exec(distCss())?.[1] ?? '';
}

describe('Carbon parts that REIKA components correct', () => {
  it('a numeric column has its header label and sort button at the end, like its figures', () => {
    expect(rule('.rds-data-table .rds-data-table__numeric .cds--table-header-label')).toContain('text-align: end');
    expect(rule('.rds-data-table .rds-data-table__numeric .cds--table-sort__flex')).toContain('justify-content: flex-end');
  });

  it('the frame of a wrapping switch grows with its buttons, so there is one line around it', () => {
    expect(rule('.rds-choice--wrap .cds--content-switcher')).toContain('block-size: auto');
  });

  it('a long sheet body never squeezes the title', () => {
    expect(rule('.rds-sheet .cds--modal-header')).toContain('flex: 0 0 auto');
  });

  it('card title and header button share one middle line', () => {
    expect(rule('.rds-card__head')).toContain('align-items: center');
  });
});
