// 1.0.2: listItem select posts name=value without JS (name, value, checked, disabled on the checkbox), and the
// standalone link modifier gives a 44px hit area with no visual change to inline links.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { listItem } from '../src/index.js';

const doc = (html) => new JSDOM(`<!doctype html><ul>${html}</ul>`).window.document;

describe('listItem select: the checkbox carries name, value and checked', () => {
  it('renders name="ids[]", value, checked and disabled on the leading input', () => {
    const html = listItem({
      title: 'Example row',
      select: { id: 'sel-42', name: 'ids[]', value: '42', checked: true, disabled: true, label: 'Select example' },
    });
    const input = doc(html).querySelector('input[type="checkbox"].rds-item__check');
    expect(input).not.toBeNull();
    expect(input.getAttribute('name')).toBe('ids[]');
    expect(input.getAttribute('value')).toBe('42');
    expect(input.hasAttribute('checked')).toBe(true);
    expect(input.hasAttribute('disabled')).toBe(true);
    expect(input.getAttribute('id')).toBe('sel-42');
  });

  it('an unchecked, enabled select has no checked or disabled attribute', () => {
    const html = listItem({ title: 'Example row', select: { id: 'sel-7', name: 'ids[]', value: '7', label: 'Select' } });
    const input = doc(html).querySelector('input.rds-item__check');
    expect(input.getAttribute('value')).toBe('7');
    expect(input.hasAttribute('checked')).toBe(false);
    expect(input.hasAttribute('disabled')).toBe(false);
  });
});

describe('standalone link (web.css)', () => {
  const css = readFileSync(new URL('../src/web.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('.rds-link--standalone is inline-flex, centred, with the 44px touch minimum', () => {
    const m = css.match(/\.rds-link--standalone\s*\{([^}]*)\}/);
    expect(m).not.toBeNull();
    expect(m[1]).toMatch(/display:\s*inline-flex/);
    expect(m[1]).toMatch(/align-items:\s*center/);
    expect(m[1]).toMatch(/min-block-size:\s*var\(--rk-touch-min\)/);
  });
  it('the plain inline .rds-link rule is unchanged (no min-block-size, no flex)', () => {
    const m = css.match(/(^|\n)\.rds-link\s*\{([^}]*)\}/);
    expect(m[2]).not.toMatch(/min-block-size|display:/);
  });
});
