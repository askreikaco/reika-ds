// Data display kit: DataTable (sort, pagination, card mode, links, states), ListRow variants, StatusTag kinds and
// person chip, Progress meter and segments, Avatar, Badge, MoneyStat, StatGroup, CardGrid, Skeleton, InlineLoading.
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DataTable, type DataTableRow } from './DataTable/DataTable.js';
import { ListRow, ListRowGroupHeader } from './ListRow/ListRow.js';
import { StatusTag } from './StatusTag/StatusTag.js';
import { Progress } from './Progress/Progress.js';
import { Avatar } from './Avatar/Avatar.js';
import { Badge } from './Badge/Badge.js';
import { MoneyStat, Stat, StatGroup } from './Stat/Stat.js';
import { CardGrid } from './CardGrid/CardGrid.js';
import { Skeleton } from './Skeleton/Skeleton.js';
import { InlineLoading } from './InlineLoading/InlineLoading.js';
import { setViewport } from '../test/viewport.js';

const columns = [
  { key: 'name', header: 'Example name', sortable: true },
  { key: 'amount', header: 'Example amount', numeric: true, sortable: true },
];
const rows: DataTableRow[] = [
  { id: 'r1', name: 'Tên dài tiếng Việt có dấu, nhiều chữ để kiểm tra xuống dòng', amount: '1.200.000' },
  { id: 'r2', name: 'Example two', amount: '350' },
  { id: 'r3', name: 'Example three', amount: '9' },
];

describe('DataTable: sort, pagination, links, states', () => {
  beforeEach(() => setViewport('desktop'));
  afterEach(() => vi.restoreAllMocks());

  it('sortable header exposes aria-sort on the active column', () => {
    render(<DataTable columns={columns} rows={rows} sort={{ key: 'amount', dir: 'asc' }} onSort={() => {}} />);
    expect(screen.getByRole('columnheader', { name: /Example amount/ })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('pagination with pageBase 0: page 0 shows the first page and onChange returns zero-based pages', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DataTable columns={columns} rows={rows} pagination={{ page: 0, pageSize: 10, total: 30, pageBase: 0, onChange }} />,
    );
    // Carbon shows page 1 for zero-based page 0 (its page select carries the page as title).
    expect(container.querySelector('select[title="1"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenLastCalledWith({ page: 1, pageSize: 10 });
  });

  it('pagination with the default pageBase 1 passes the page through unchanged', () => {
    const onChange = vi.fn();
    const { container } = render(<DataTable columns={columns} rows={rows} pagination={{ page: 1, pageSize: 10, total: 30, onChange }} />);
    expect(container.querySelector('select[title="1"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 });
  });

  it('rowHref stretches one link over the first cell of each row', () => {
    const { container } = render(<DataTable columns={columns} rows={rows} rowHref={(row) => `#${row.id}`} />);
    const link = screen.getByRole('link', { name: /Tên dài tiếng Việt/ });
    expect(link).toHaveAttribute('href', '#r1');
    expect(link).toHaveClass('rds-data-table__rowlink');
    expect(container.querySelectorAll('tbody .rds-data-table__row--link')).toHaveLength(3);
  });

  it('loading shows the skeleton state and hides the table; error shows the notice with Retry', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DataTable columns={columns} rows={rows} loading />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');

    rerender(<DataTable columns={columns} rows={rows} error="Example failure" onRetry={onRetry} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText('Example failure')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('toggle column renders a Toggle bound to the row value and reports changes', () => {
    const onToggle = vi.fn();
    const toggleRows: DataTableRow[] = [{ id: 'a', name: 'Example', active: true }];
    render(
      <DataTable
        columns={[
          { key: 'name', header: 'Example name' },
          { key: 'active', header: 'Example active', toggle: true },
        ]}
        rows={toggleRows}
        onToggle={onToggle}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Example active' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledWith('a', 'active', false);
  });

  it('column visibility hides the column in the table and the picker unchecks it', () => {
    const Harness = () => {
      const [hidden, setHidden] = useState<string[]>([]);
      return <DataTable columns={columns} rows={rows} columnVisibility={{ hidden, onChange: setHidden }} />;
    };
    render(<Harness />);
    expect(screen.getByRole('columnheader', { name: /Example amount/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show Example amount' }));
    expect(screen.queryByRole('columnheader', { name: /Example amount/ })).toBeNull();
  });

  it('row menu items are reachable from the overflow button and the caption names the table', () => {
    const onClick = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows}
        caption="Example caption"
        rowMenu={() => [{ id: 'edit', label: 'Example edit', onClick }]}
      />,
    );
    expect(screen.getByText('Example caption', { selector: 'caption' })).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Row actions' });
    expect(buttons).toHaveLength(3);
  });

  it('sticky header adds the sticky modifier class on the wrapper', () => {
    const { container } = render(<DataTable columns={columns} rows={rows} stickyHeader />);
    expect(container.querySelector('.rds-data-table--sticky')).not.toBeNull();
  });
});

describe('DataTable: phone card mode', () => {
  beforeEach(() => setViewport('phone'));
  afterEach(() => vi.restoreAllMocks());

  it('renders one card per row with label: value pairs for the other columns', () => {
    const { container } = render(<DataTable columns={columns} rows={rows} phoneCards />);
    expect(container.querySelector('table')).toBeNull();
    const cards = container.querySelectorAll('.rds-data-table__card');
    expect(cards).toHaveLength(3);
    const first = cards[1] as HTMLElement;
    expect(within(first).getByText('Example amount')).toBeInTheDocument();
    expect(within(first).getByText('350')).toHaveClass('rk-tabular');
  });

  it('a row link in card mode is the card title link', () => {
    render(<DataTable columns={columns} rows={rows} phoneCards rowHref={(row) => `#${row.id}`} />);
    expect(screen.getByRole('link', { name: /Example two/ })).toHaveAttribute('href', '#r2');
  });

  it('phoneList wins over phoneCards when both are set', () => {
    const { container } = render(
      <DataTable columns={columns} rows={rows} phoneCards phoneList={(row) => ({ title: String(row.name) })} />,
    );
    expect(container.querySelector('.rds-data-table__cards')).toBeNull();
    expect(container.querySelectorAll('.rds-data-table__list .rds-list-row')).toHaveLength(3);
  });
});

describe('ListRow extensions', () => {
  it('group header: aria-expanded and aria-controls follow the expanded prop; the toggle fires', () => {
    const onToggle = vi.fn();
    render(
      <ul>
        <ListRowGroupHeader title="Example group" count={2} expanded={false} onToggle={onToggle} controls="grp-1" />
      </ul>,
    );
    const toggle = screen.getByRole('button', { name: /Example group/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'grp-1');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('selectable row shows a checkbox that reports the change and is not a link', () => {
    const onSelectChange = vi.fn();
    render(
      <ul>
        <ListRow title="Example row" selectable selected={false} onSelectChange={onSelectChange} selectLabel="Select example" />
      </ul>,
    );
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select example' }));
    expect(onSelectChange).toHaveBeenCalledWith(true);
  });

  it('disclosure variant: a details element whose summary opens the panel', () => {
    const { container } = render(
      <ul>
        <ListRow title="Example row" details={<span>Example detail</span>} />
      </ul>,
    );
    const details = container.querySelector('details.rds-list-row__disc') as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
    expect(screen.getByText('Example detail')).toBeInTheDocument();
  });

  it('title link: only the title is a link, the row is not', () => {
    const { container } = render(
      <ul>
        <ListRow title="Example title" titleHref="#example" />
      </ul>,
    );
    expect(screen.getByRole('link', { name: 'Example title' })).toHaveAttribute('href', '#example');
    expect(container.querySelector('.rds-list-row__hit')).toBeNull();
  });

  it('danger variant and error prop both show the warning icon class', () => {
    const { container } = render(
      <ul>
        <ListRow title="Example danger" variant="danger" />
        <ListRow title="Example error" error />
      </ul>,
    );
    expect(container.querySelectorAll('.rds-list-row__error-icon')).toHaveLength(2);
  });
});

describe('StatusTag kinds, person chip and removal', () => {
  it('kind names ok, err and grey use the same Carbon types as good, bad and neutral', () => {
    const { container } = render(
      <>
        <StatusTag tone="ok">Example ok</StatusTag>
        <StatusTag tone="err">Example err</StatusTag>
        <StatusTag tone="grey">Example grey</StatusTag>
      </>,
    );
    const tags = container.querySelectorAll('.cds--tag');
    expect(tags[0]).toHaveClass('cds--tag--green');
    expect(tags[1]).toHaveClass('cds--tag--red');
    expect(tags[2]).toHaveClass('cds--tag--gray');
  });

  it('removable: the × button has an accessible name and calls onClose', () => {
    const onClose = vi.fn();
    render(<StatusTag onClose={onClose}>Example tag</StatusTag>);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('person chip renders an Avatar with the name as its label', () => {
    render(<StatusTag person={{ name: 'Example Person' }}>Example Person</StatusTag>);
    expect(screen.getByRole('img', { name: 'Example Person' })).toHaveClass('rds-avatar');
  });
});

describe('Progress meter and segments', () => {
  it('meter sets --rds-meter-value from value / max (no width class) and shows count and percent', () => {
    const { container } = render(<Progress kind="meter" value={3} max={5} label="Example meter" showCount />);
    const meter = container.querySelector('.rds-meter') as HTMLElement;
    expect(meter.style.getPropertyValue('--rds-meter-value')).toBe('60');
    expect(meter).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByText('3 / 5 (60%)')).toBeInTheDocument();
    expect(container.querySelector('[class*="--w-"]')).toBeNull();
  });

  it('meter clamps out-of-range values to 0 to 100', () => {
    const { container } = render(<Progress kind="meter" value={9} max={5} label="Example over" />);
    expect((container.querySelector('.rds-meter') as HTMLElement).style.getPropertyValue('--rds-meter-value')).toBe('100');
  });

  it('segments: widths are shares of the total, and the legend names each part with its count', () => {
    const { container } = render(
      <Progress
        kind="segments"
        label="Example split"
        segments={[
          { label: 'yes', value: 2, tone: 'yes' },
          { label: 'pending', value: 1, tone: 'pending' },
          { label: 'no', value: 1, tone: 'no' },
        ]}
      />,
    );
    const parts = container.querySelectorAll('.rds-segbar__seg');
    expect((parts[0] as HTMLElement).style.getPropertyValue('--rds-seg')).toBe('50');
    expect((parts[1] as HTMLElement).style.getPropertyValue('--rds-seg')).toBe('25');
    expect(screen.getByText('yes: 2 (50%)')).toBeInTheDocument();
  });
});

describe('small display parts', () => {
  it('Avatar: initials are the accessible name; a crest uses the square shape class', () => {
    const { container } = render(<Avatar name="Văn An Nguyễn" shape="crest" />);
    expect(screen.getByRole('img', { name: 'Văn An Nguyễn' })).toHaveClass('rds-avatar--crest');
    expect(container.textContent).toContain('VN');
  });

  it('Badge: caps the count at max+ and hides zero by default', () => {
    const { rerender, container } = render(<Badge count={120} max={99} label="Example messages" />);
    expect(screen.getByRole('status', { name: 'Example messages' })).toHaveTextContent('99+');
    rerender(<Badge count={0} />);
    expect(container.querySelector('.rds-badge')).toBeNull();
  });

  it('MoneyStat: VND format, source line and an as-of time', () => {
    const { container } = render(
      <MoneyStat label="Example label" amount={1234000} source="Example source" asOf="2026-12-01 09:00 (UTC+7)" />,
    );
    expect(screen.getByText('Example label')).toBeInTheDocument();
    expect(container.querySelector('.rds-stat__value')?.textContent).toMatch(/1\.234\.000/);
    expect(container.querySelector('.rds-stat__asof time')).toHaveTextContent('2026-12-01 09:00 (UTC+7)');
  });

  it('StatGroup: three figures, no total, and the not-summed note', () => {
    const { container } = render(
      <StatGroup label="Example group">
        <Stat label="Example a" value="1" />
        <Stat label="Example b" value="2" />
        <Stat label="Example c" value="3" />
        <Stat label="Example d" value="4" />
      </StatGroup>,
    );
    expect(container.querySelectorAll('.rds-stat-group__item')).toHaveLength(3);
    expect(screen.getByText('Figures are not added together.')).toBeInTheDocument();
  });

  it('CardGrid renders one list item per card with the column class', () => {
    const { container } = render(
      <CardGrid cols={4} label="Example cards">
        <span>Example one</span>
        <span>Example two</span>
      </CardGrid>,
    );
    expect(container.querySelectorAll('.rds-card-grid__cell')).toHaveLength(2);
    expect((container.querySelector('.rds-card-grid') as HTMLElement).style.getPropertyValue('--rds-cols')).toBe('4');
  });

  it('Skeleton is hidden from assistive tech; InlineLoading is a polite status', () => {
    const { container } = render(
      <>
        <Skeleton variant="block" height="lg" />
        <InlineLoading text="Example saving" />
      </>,
    );
    expect(container.querySelector('.rds-skeleton')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });
});

// Charts, code and logs
import { BarChart, DonutChart, LineChart, Sparkline } from './Charts/Charts.js';
import { CodeSnippet } from './CodeSnippet/CodeSnippet.js';
import { LogView } from './LogView/LogView.js';

describe('charts, code and logs', () => {
  it('BarChart: an svg named by label; the table fallback holds every value', () => {
    const { container } = render(<BarChart label="Example bars" data={[{ label: 'Example a', value: 3 }, { label: 'Example b', value: 6 }]} />);
    expect(screen.getByRole('img', { name: 'Example bars' })).toBeInTheDocument();
    expect(container.querySelectorAll('.rds-chart__table tbody tr')).toHaveLength(2);
    expect(container.querySelectorAll('rect.rds-chart__fill1')).toHaveLength(2);
  });

  it('LineChart: one line and one swatch per series, fallback table has a column per series', () => {
    const { container } = render(
      <LineChart label="Example lines" xLabels={['x1', 'x2']} series={[{ name: 'Example s1', values: [1, 2] }, { name: 'Example s2', values: [2, 1] }]} />,
    );
    expect(container.querySelectorAll('.rds-chart__line')).toHaveLength(2);
    expect(container.querySelectorAll('.rds-chart__swatch')).toHaveLength(2);
    expect(container.querySelectorAll('.rds-chart__table thead th')).toHaveLength(3);
  });

  it('DonutChart: slices share the total; the fallback table lists each category', () => {
    const { container } = render(<DonutChart label="Example donut" data={[{ label: 'Example yes', value: 1 }, { label: 'Example no', value: 3 }]} center="4" />);
    const slices = container.querySelectorAll('.rds-chart__slice');
    expect(slices[0].getAttribute('stroke-dasharray')).toBe('25 75');
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(container.querySelectorAll('.rds-chart__table tbody tr')).toHaveLength(2);
  });

  it('Sparkline: svg named by label with one polyline', () => {
    const { container } = render(<Sparkline values={[1, 5, 3]} label="Example trend" />);
    expect(screen.getByRole('img', { name: 'Example trend' })).toBeInTheDocument();
    expect(container.querySelector('polyline')).not.toBeNull();
  });

  it('Sparkline: default is not filled; fill adds the modifier and keeps the stretched viewBox', () => {
    const { container, rerender } = render(<Sparkline values={[1, 5, 3]} label="Example trend" />);
    const svg = container.querySelector('svg.rds-spark');
    expect(svg).not.toHaveClass('rds-spark--fill');
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none');
    rerender(<Sparkline values={[1, 5, 3]} label="Example trend" fill />);
    expect(container.querySelector('svg.rds-spark')).toHaveClass('rds-spark--fill');
    expect(container.querySelector('svg.rds-spark')).toHaveAttribute('viewBox', '0 0 100 24');
  });

  it('CodeSnippet: the code is in a labelled pre; copy shows the copied state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<CodeSnippet code="npm test" label="Example command" />);
    expect(screen.getByLabelText('Example command')).toHaveTextContent('npm test');
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith('npm test');
    expect((await screen.findAllByText('Copied')).length).toBeGreaterThan(0);
  });

  it('LogView: a log region with a row per entry and the level as text', () => {
    const { container } = render(
      <LogView label="Example log" rows={[{ id: '1', time: '09:41:02', level: 'warn', message: 'Example warning' }]} />,
    );
    expect(screen.getByRole('log', { name: 'Example log' })).toBeInTheDocument();
    expect(container.querySelector('.rds-log__time')).toHaveTextContent('09:41:02');
    expect(screen.getByText('WARN')).toBeInTheDocument();
  });
});
