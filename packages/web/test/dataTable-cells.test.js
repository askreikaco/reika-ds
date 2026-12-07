// @vitest-environment jsdom
// dataTable cell objects ({ text, title, href }) and the truncate column (web).
import { describe, expect, it } from 'vitest';
import { dataTable } from '../src/index.js';

describe('dataTable cell objects and truncate', () => {
  const base = { id: 'dt-x', label: 'Example table', columns: [{ key: 'name', header: 'Name', truncate: true }, { key: 'note', header: 'Note' }] };

  it('a cell { text, title, href } escapes the text, sets title, and links the text', () => {
    const html = dataTable({ ...base, rows: [{ id: 'r1', cells: { name: { text: '<b>Example</b>', title: 'Full <i>name</i>', href: '#example' }, note: 'x' } }] });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('td b')).toBeNull();
    const link = doc.querySelector('a.rds-dt__cell-link');
    expect(link.textContent).toBe('<b>Example</b>');
    expect(link.getAttribute('href')).toBe('#example');
    expect(doc.querySelector('td[title]').getAttribute('title')).toBe('Full <i>name</i>');
  });

  it('a cell object with an unsafe href renders no link (safeHref)', () => {
    const html = dataTable({ ...base, rows: [{ id: 'r1', cells: { name: { text: 'Example', href: 'javascript:alert(1)' }, note: 'x' } }] });
    expect(html).not.toMatch(/javascript:/);
    expect(new DOMParser().parseFromString(html, 'text/html').querySelector('a.rds-dt__cell-link').getAttribute('href')).toBe('#');
  });

  it('a truncate column: one-line ellipsis span, the td is marked, and the title is the text when no title is given', () => {
    const html = dataTable({ ...base, rows: [{ id: 'r1', cells: { name: 'Example long name', note: 'x' } }] });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const td = doc.querySelector('td.rds-dt__td--truncate');
    expect(td).not.toBeNull();
    expect(td.querySelector('span.rds-dt__ellipsis').getAttribute('title')).toBe('Example long name');
    expect(doc.querySelectorAll('td.rds-dt__td--truncate').length).toBe(1);
  });

  it('a truncate cell with an object uses its title, and non-truncate columns get no ellipsis span', () => {
    const html = dataTable({ ...base, rows: [{ id: 'r1', cells: { name: { text: 'Example', title: 'Shown in title' }, note: 'plain' } }] });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('span.rds-dt__ellipsis').getAttribute('title')).toBe('Shown in title');
    const noteTd = doc.querySelectorAll('td')[1];
    expect(noteTd.querySelector('.rds-dt__ellipsis')).toBeNull();
    expect(noteTd.textContent).toBe('plain');
  });
});
