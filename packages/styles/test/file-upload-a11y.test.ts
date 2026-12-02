import { describe, expect, it } from 'vitest';
import { distCss, ruleDeclarations } from './helpers';

// The file input stays focusable: it is visually hidden, not display:none, and the browse label shows its focus.
describe('file upload picker is keyboard reachable', () => {
  it('the input is visually hidden, not display:none', () => {
    const rule = ruleDeclarations(distCss(), 'rds-file-upload__input');
    expect(rule['display']).toBeUndefined();
    expect(rule['position']).toBe('absolute');
    expect(rule['clip-path']).toBe('inset(50%)');
  });

  it('the browse label shows a focus ring while its input has focus', () => {
    const rule = ruleDeclarations(distCss(), 'rds-file-upload__browse:has(.rds-file-upload__input:focus-visible)');
    expect(rule['outline']).toBe('0.125rem solid var(--cds-focus)');
  });
});
