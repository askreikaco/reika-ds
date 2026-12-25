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

  it('toolbar chips take only the font family from the page, so its line height never cuts a letter', () => {
    const chip = rule('.rds-toolbar__chip.cds--tag');
    expect(chip).toContain('font-family: inherit');
    expect(chip).not.toMatch(/font: |line-height/);
  });

  it('chips stay on one row that scrolls sideways', () => {
    expect(rule('.rds-toolbar__chips')).toContain('overflow-x: auto');
    expect(distCss()).not.toMatch(/\.rds-toolbar__chips[^{]*\{[^}]*flex-wrap: wrap/);
  });

  it('phone: the search row stays under the app bar', () => {
    const css = distCss();
    const at = css.indexOf('position: sticky', css.indexOf('.rds-toolbar .rds-toolbar__main {'));
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(css.lastIndexOf('@media', at), at)).toMatch(/^@media \(max-width: [\d.]+rem\)/);
  });

  it('a field grid has two phone columns only when asked', () => {
    expect(rule('.rds-field-grid--phone-2')).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(rule('.rds-field-grid')).not.toContain('grid-template-columns: repeat');
  });
});
