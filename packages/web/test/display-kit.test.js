// Data display kit (web): dataTable, tag kinds/person/remove, listItem select/disclosure, itemGroup, avatar, badge,
// meter, segmentBar, stat/moneyStat/statGrid/statGroup, cardGrid, clickableCard, timeline dot/redacted, section untitled.
import { describe, expect, it } from 'vitest';
import * as W from '../src/index.js';
const { raw } = W;

const cols = [
  { key: 'name', header: 'Example name', sortable: true },
  { key: 'amount', header: 'Example amount', numeric: true, sort: 'asc', sortHref: '?sort=amount' },
];
const rows = [
  { id: 'r1', href: '#r1', cells: { name: 'Tên dài tiếng Việt có dấu, nhiều chữ để kiểm tra xuống dòng', amount: '1.200' }, menu: [{ label: 'Example edit', value: 'edit' }, { label: 'Example delete', value: 'del', tone: 'danger' }] },
  { id: 'r2', cells: { name: 'Example two', amount: raw('<b>350</b>') } },
];

describe('dataTable (web)', () => {
  it('needs an id and a label', () => {
    expect(() => W.dataTable({ columns: cols, rows })).toThrow(/id/);
    expect(() => W.dataTable({ id: 'x', columns: cols, rows })).toThrow(/label/);
  });

  it('sort: aria-sort on the active header; the sort link is the header content', () => {
    const html = W.dataTable({ id: 'dt', label: 'Example table', columns: cols, rows });
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('href="?sort=amount"');
    expect(html).toContain('rds-dt__numeric');
  });

  it('cells are escaped; raw() cell markup is kept; numeric cells carry tabular class and data-label', () => {
    const html = W.dataTable({ id: 'dt', label: 'Example table', columns: cols, rows: [{ id: 'z', cells: { name: '<img onerror=x>', amount: raw('<b>1</b>') } }] });
    expect(html).toContain('&lt;img onerror=x&gt;');
    expect(html).toContain('<b>1</b>');
    expect(html).toContain('data-label="Example amount"');
    expect(html).toContain('rds-tabular');
  });

  it('row href: one link in the first cell; the row gets the link modifier', () => {
    const html = W.dataTable({ id: 'dt', label: 'Example table', columns: cols, rows });
    expect(html.match(/class="rds-dt__rowlink"/g)).toHaveLength(1);
    expect(html).toContain('rds-dt__row--link');
  });

  it('row menu: trigger points at a menu with a unique id per row; menu items keep their tone', () => {
    const html = W.dataTable({ id: 'dt', label: 'Example table', columns: cols, rows });
    expect(html).toContain('aria-controls="dt-m-r1"');
    expect(html).toContain('id="dt-m-r1"');
    expect(html).toContain('rds-menu__item--danger');
    expect(html).not.toContain('dt-m-r2');
  });

  it('pagination (pageBase 0): page 0 shows the range 1-N, links only where they apply', () => {
    const html = W.dataTable({
      id: 'dt', label: 'Example table', columns: cols, rows,
      pagination: { page: 0, pageSize: 2, total: 5, pageBase: 0, prevHref: '?p=0', nextHref: '?p=1' },
    });
    expect(html).toContain('1-2 / 5');
    expect(html).not.toContain('href="?p=0"');
    expect(html).toContain('href="?p=1"');
  });

  it('pagination (default pageBase 1): last page has no next link', () => {
    const html = W.dataTable({
      id: 'dt', label: 'Example table', columns: cols, rows,
      pagination: { page: 2, pageSize: 2, total: 5, prevHref: '?p=1', nextHref: '?p=3' },
    });
    expect(html).toContain('5-5 / 5');
    expect(html).not.toContain('href="?p=3"');
    expect(html).toContain('href="?p=1"');
  });

  it('empty, loading and error render their own states (no table)', () => {
    expect(W.dataTable({ id: 'dt', label: 'L', columns: cols, rows: [], empty: { title: 'Example none' } })).toContain('Example none');
    expect(W.dataTable({ id: 'dt', label: 'L', columns: cols, rows, loading: 'Example loading' })).toContain('aria-busy="true"');
    const err = W.dataTable({ id: 'dt', label: 'L', columns: cols, rows, error: 'Example failed' });
    expect(err).toContain('role="alert"');
    expect(err).not.toContain('<table');
  });

  it('hidden columns are not rendered; sticky adds the modifier', () => {
    const html = W.dataTable({ id: 'dt', label: 'L', columns: [{ key: 'name', header: 'Example name' }, { key: 'amount', header: 'Example amount', hidden: true }], rows, sticky: true });
    expect(html).not.toContain('Example amount');
    expect(html).toContain('rds-dt--sticky');
  });
});

describe('tag kinds, person chip and remove (web)', () => {
  it('kind names map to the tone classes; caution has its own tone', () => {
    expect(W.tag('x', { tone: 'ok' })).toContain('rds-tag--success');
    expect(W.tag('x', { tone: 'err' })).toContain('rds-tag--error');
    expect(W.tag('x', { tone: 'grey' })).toContain('rds-tag--gray');
    expect(W.tag('x', { tone: 'caution' })).toContain('rds-tag--caution');
  });

  it('purple is a tag tone (Carbon purple token, same name as the React tone)', () => {
    expect(W.tag('x', { tone: 'purple' })).toContain('rds-tag--purple');
  });

  it('remove: the × button carries an accessible name', () => {
    const html = W.tag('Example', { remove: { label: 'Example remove' } });
    expect(html).toContain('aria-label="Example remove"');
    expect(html).toContain('rds-tag__remove');
  });

  it('remove needs a label', () => {
    expect(() => W.tag('x', { remove: {} })).toThrow(/label/);
  });

  it('person chip: an avatar leads the tag', () => {
    const html = W.tag('Example Person', { person: { name: 'Example Person' } });
    expect(html).toContain('rds-tag--person');
    expect(html).toContain('aria-label="Example Person"');
  });
});

describe('list item extensions (web)', () => {
  it('select: a checkbox sits outside the link', () => {
    const html = W.listItem({ title: 'Example', href: '#a', select: { id: 'c1', name: 'c', label: 'Select example', checked: true } });
    expect(html).toContain('<input type="checkbox" class="rds-item__check" id="c1" name="c" checked aria-label="Select example">');
    expect(html.indexOf('rds-item__check')).toBeLessThan(html.indexOf('<a '));
  });

  it('disclosure: native details with the body as summary', () => {
    const html = W.listItem({ title: 'Example', disclosure: 'Example detail' });
    expect(html).toContain('<details class="rds-item__disc">');
    expect(html).toContain('Example detail');
  });

  it('itemGroup: details with a summary and the items list', () => {
    const html = W.itemGroup({ title: 'Example group', count: 2, items: W.list([{ title: 'a' }]) });
    expect(html).toContain('<details class="rds-item-group__fold" open>');
    expect(html).toContain('rds-item__count');
    expect(html).toContain('rds-item-group__items');
  });

  it('tile leading class is set', () => {
    expect(W.listItem({ title: 'x', leadingTile: true })).toContain('rds-item--tile');
  });
});

describe('avatar, badge, skeleton, inline loading (web)', () => {
  it('avatar: initials are aria-hidden inside a labelled image; a photo uses alt = name', () => {
    const html = W.avatar('Văn An Nguyễn', { shape: 'crest' });
    expect(html).toContain('role="img" aria-label="Văn An Nguyễn"');
    expect(html).toContain('>VN<');
    expect(W.avatar('Example', { src: 'https://example.com/p.png' })).toContain('alt="Example"');
  });

  it('badge: caps at max+ and hides at zero; a child becomes the anchor', () => {
    expect(W.badge(120, { max: 99, label: 'Example messages' })).toContain('aria-label="Example messages"');
    expect(W.badge(120)).toContain('99+');
    expect(W.badge(0, { children: raw('<i>x</i>') })).toBe('<i>x</i>');
    expect(W.badge(2, { children: raw('<i>x</i>') })).toContain('rds-badge-anchor');
  });

  it('skeleton is hidden from assistive tech; inline loading is a polite status', () => {
    expect(W.skeleton({ variant: 'block', height: 'lg' })).toContain('aria-hidden="true"');
    const html = W.inlineLoading('Example saving', { status: 'finished' });
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('data-status="finished"');
  });
});

describe('meter, segments, stat (web)', () => {
  it('meter: a native progress bar (value is the percent) and the count and percent text', () => {
    const html = W.meter({ value: 3, max: 5, label: 'Example meter', showCount: true });
    expect(html).toContain('<progress class="rds-progress__bar" value="60" max="100"');
    expect(html).not.toContain('style=');
    expect(html).toContain('3 / 5 (60%)');
  });

  it('meter clamps to 0..100 and needs a label', () => {
    expect(W.meter({ value: -4, max: 10, label: 'x' })).toContain('value="0" max="100"');
    expect(() => W.meter({ value: 1 })).toThrow(/label/);
  });

  it('segmentBar: shares of the total in --rds-seg and a legend that carries the meaning', () => {
    const html = W.segmentBar({ label: 'Example split', segments: [{ label: 'yes', value: 3, tone: 'yes' }, { label: 'no', value: 1, tone: 'no' }] });
    expect(html).toContain('<rect class="rds-segbar__rect rds-segbar__fill--yes" x="0" y="0" width="75" height="100">');
    expect(html).toContain('<rect class="rds-segbar__rect rds-segbar__fill--no" x="75" y="0" width="25" height="100">');
    expect(html).not.toContain('style=');
    expect(html).toContain('yes: 3 (75%)');
  });

  it('moneyStat: VND format, source line, as-of time', () => {
    const html = W.moneyStat({ label: 'Example', amount: 1234000, source: 'Example source', asOf: '2026-12-01 09:00 (UTC+7)' });
    expect(html).toContain('1.234.000');
    expect(html).toContain('as of <time>2026-12-01 09:00 (UTC+7)</time>');
    expect(html).toContain('Example source');
  });

  it('stat: KPI variant class; trend text is escaped', () => {
    const html = W.stat({ label: 'Example', value: '12', variant: 'kpi', trend: { dir: 'up', text: '<x>' } });
    expect(html).toContain('rds-stat--kpi');
    expect(html).toContain('&lt;x&gt;');
  });

  it('statGroup: at most three figures and the not-summed note', () => {
    const html = W.statGroup(['a', 'b', 'c', 'd'].map((t) => W.stat({ label: t, value: t })), { label: 'Example group' });
    expect(html.match(/rds-stat-group__item"/g)).toHaveLength(3);
    expect(html).toContain('Figures are not added together.');
  });

  it('statGrid: columns from the cols option (default 3)', () => {
    expect(W.statGrid(['x'], { cols: 2 })).toContain('rds-stat-grid__inner rds-stat-grid--cols-2');
    expect(W.statGrid(['x'])).toContain('rds-stat-grid--cols-3');
    expect(W.statGrid(['x'])).not.toContain('style=');
  });
});

describe('cards and timeline (web)', () => {
  it('cardGrid: cells per card and md columns capped at 2', () => {
    const html = W.cardGrid(['a', 'b'], { cols: 4 });
    expect(html.match(/rds-card-grid__cell/g)).toHaveLength(2);
    expect(html).toContain('rds-card-grid--cols-4 rds-card-grid--md-2');
    expect(html).not.toContain('style=');
  });

  it('clickableCard: one anchor with the title and an escaped meta line', () => {
    const html = W.clickableCard({ href: '#x', title: 'Example', meta: '<b>m</b>' });
    expect(html.startsWith('<a ')).toBe(true);
    expect(html).toContain('&lt;b&gt;m&lt;/b&gt;');
  });

  it('timeline dot variant, and a redacted private entry with an accessible label', () => {
    expect(W.timelineItem({ date: '1952', title: 'x', variant: 'dot' })).toContain('rds-tl--dot');
    const red = W.timelineItem({ date: '1952', title: 'secret', redacted: true });
    expect(red).toContain('rds-tl--redacted');
    expect(red).not.toContain('secret');
    expect(red).toContain('aria-label="Private entry, not shown"');
  });

  it('untitled section has no heading', () => {
    const html = W.section({ untitled: true, body: 'Example body', label: 'Example region' });
    expect(html).not.toContain('<h2');
    expect(html).toContain('rds-section--untitled');
    expect(html).toContain('aria-label="Example region"');
  });
});


describe('code, log and charts (web)', () => {
  it('codeSnippet: escaped code, a labelled selectable block and a copy button hook', () => {
    const html = W.codeSnippet('<rm -rf>', { label: 'Example command' });
    expect(html).toContain('&lt;rm -rf&gt;');
    expect(html).toContain('aria-label="Example command"');
    expect(html).toContain('data-rds-copy');
  });

  it('logView: rows with a text level tag; the message is escaped unless raw()', () => {
    const html = W.logView([{ time: '09:41', level: 'warn', message: '<i>x</i>' }, { time: '09:42', level: 'nope', message: raw('<b>y</b>') }], { label: 'Example log' });
    expect(html).toContain('role="log"');
    expect(html).toContain('&lt;i&gt;x&lt;/i&gt;');
    expect(html).toContain('<b>y</b>');
    expect(html).toContain('>WARN<');
    expect(html).toContain('>INFO<');
  });

  it('sparkline: an svg with the polyline in the chart stroke class', () => {
    const html = W.sparkline([1, 4, 2], { label: 'Example trend' });
    expect(html).toContain('role="img"');
    expect(html).toContain('rds-chart__stroke1');
    expect(W.sparkline([], { label: 'Example empty' })).toContain('<svg');
  });

  it('barChart, lineChart, donutChart: svg with a label, legend swatches and a closed data table', () => {
    const bar = W.barChart({ label: 'Example bars', data: [{ label: 'a', value: 3 }, { label: 'b', value: 6 }] });
    expect(bar).toContain('aria-label="Example bars"');
    expect(bar).toContain('<details class="rds-chart__table">');
    expect(bar).toContain('<td class="rds-chart__num">6</td>');
    const line = W.lineChart({ label: 'Example lines', xLabels: ['x1', 'x2'], series: [{ name: 'Example s1', values: [1, 2] }, { name: 'Example s2', values: [2, 1] }] });
    expect(line.match(/rds-chart__line/g)).toHaveLength(2);
    expect(line).toContain('rds-chart__swatch rds-chart__fill2');
    const donut = W.donutChart({ label: 'Example donut', data: [{ label: 'yes', value: 1 }, { label: 'no', value: 1 }] });
    expect(donut).toContain('stroke-dasharray="50.00 50.00"');
    expect(donut).toContain('Data table');
  });

  it('charts need a label', () => {
    expect(() => W.barChart({ data: [] })).toThrow(/label/);
  });
});

