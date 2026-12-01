// Strict CSP (style-src 'self', no 'unsafe-inline'): browsers drop style="" attributes, so no helper may emit one.
// Every exported helper that can emit markup is rendered here with sample input; the output must contain no " style=".
import { describe, expect, it } from 'vitest';
import * as W from '../src/index.js';
import { nameHash } from '../src/components.js';

const samples = {
  meter: () => W.meter({ value: 3, max: 5, label: 'Example meter' }),
  segmentBar: () => W.segmentBar({ label: 'Example split', segments: [{ label: 'yes', value: 3, tone: 'yes' }, { label: 'no', value: 1, tone: 'no' }] }),
  statGrid: () => W.statGrid([W.stat({ label: 'Example', value: '1' })], { cols: 4, label: 'Example grid' }),
  statGroup: () => W.statGroup([W.stat({ label: 'Example', value: '1' })], { label: 'Example group' }),
  stat: () => W.stat({ label: 'Example', value: '1', trend: { dir: 'up', text: 'Example' } }),
  moneyStat: () => W.moneyStat({ label: 'Example', amount: 1000, source: 'Example', asOf: 'now' }),
  cardGrid: () => W.cardGrid(['a', 'b', 'c'], { cols: 3, label: 'Example cards' }),
  avatar: () => W.avatar('Example Name'),
  dataTable: () => W.dataTable({ id: 'dt-csp', label: 'Example', columns: [{ key: 'a', header: 'A', truncate: true }], rows: [{ id: 'r', cells: { a: { text: 'x', title: 'y' } } }] }),
  clickableCard: () => W.clickableCard({ href: '#x', title: 'Example', meta: 'm' }),
  menu: () => W.menu({ id: 'm-csp', label: 'Example', items: [{ label: 'a', type: 'radio', checked: true }, { label: 'b', type: 'checkbox' }] }),
};

describe('no inline style attributes (strict CSP)', () => {
  for (const [name, render] of Object.entries(samples)) {
    it(`${name} emits no style attribute`, () => {
      const html = render();
      expect(typeof html).toBe('string');
      expect(html).not.toMatch(/\sstyle=/);
    });
  }

  it('every exported helper in the sample list exists (keeps the list honest)', () => {
    for (const name of Object.keys(samples)) expect(typeof W[name], name).toBe('function');
  });

  it('avatar colour class: one of six, the same for the same name', () => {
    const a = W.avatar('Example Name');
    const b = W.avatar('Example Name');
    expect(a).toBe(b);
    expect(a).toMatch(/rds-avatar--c[1-6]\b/);
  });

  it('the hash is stable and unsigned', () => {
    expect(nameHash('Example')).toBe(nameHash('Example'));
    expect(nameHash('Example')).toBeGreaterThanOrEqual(0);
  });

  it('meter shows the count and percent by default and hides it with showCount false', () => {
    expect(W.meter({ value: 1, max: 4, label: 'x' })).toContain('1 / 4 (25%)');
    expect(W.meter({ value: 1, max: 4, label: 'x', showCount: false })).not.toContain('rds-progress__count');
  });
});
