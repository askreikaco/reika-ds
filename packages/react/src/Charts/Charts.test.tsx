import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { BarChart, StackedBarChart } from './Charts.js';

const DATA = [
  { label: 'Example a', value: 2 },
  { label: 'Example b', value: 5 },
  { label: 'Example c', value: 3 },
];

describe('BarChart', () => {
  it('vertical default: one image with the accessible name, bars in data order', () => {
    const { container } = render(<BarChart data={DATA} label="Example bars" />);
    expect(screen.getByRole('img', { name: 'Example bars' })).toBeInTheDocument();
    expect(container.querySelectorAll('rect')).toHaveLength(3);
  });

  it('comparison: one dashed line on the same scale, legend names both series', () => {
    const { container } = render(
      <BarChart data={DATA} label="Example compare" barName="Example now" comparison={{ name: 'Example last year', values: [1, 4, 2] }} />,
    );
    const line = container.querySelector('polyline');
    expect(line).not.toBeNull();
    expect(line).toHaveClass('rds-chart__dash');
    expect(screen.getByText('Example now')).toBeInTheDocument();
    expect(screen.getAllByText('Example last year').length).toBeGreaterThan(0);
  });

  it('sort desc: horizontal rows start with the largest value', () => {
    const { container } = render(<BarChart data={DATA} label="Example sorted" orientation="horizontal" sort="desc" />);
    const labels = [...container.querySelectorAll('.rds-hbar__label')].map((el) => el.textContent);
    expect(labels).toEqual(['Example b', 'Example c', 'Example a']);
  });

  it('diverging: negative values fill left of the centre line, positive values right', () => {
    const { container } = render(
      <BarChart data={[{ label: 'Example neg', value: -4 }, { label: 'Example pos', value: 2 }]} label="Example diverging" orientation="horizontal" diverging />,
    );
    const fills = container.querySelectorAll<HTMLElement>('.rds-hbar__fill');
    expect(fills[0].style.getPropertyValue('--rds-bar-start')).toBe('0');
    expect(fills[0].style.getPropertyValue('--rds-bar-size')).toBe('50');
    expect(fills[1].style.getPropertyValue('--rds-bar-start')).toBe('50');
    expect(fills[1].style.getPropertyValue('--rds-bar-size')).toBe('25');
    expect(fills[0]).toHaveClass('rds-hbar__fill--negative');
  });

  it('the data table fallback holds every value', () => {
    const { container } = render(<BarChart data={DATA} label="Example table" orientation="horizontal" />);
    const table = container.querySelector('table');
    expect(table).not.toBeNull();
    expect(within(table as HTMLElement).getAllByRole('row')).toHaveLength(4);
  });
});

describe('StackedBarChart', () => {
  it('one column per category, one rect per part, legend names each series', () => {
    const { container } = render(
      <StackedBarChart
        categories={['Example jan', 'Example feb']}
        series={[
          { name: 'Example salary', values: [10, 12] },
          { name: 'Example bonus', values: [2, 0] },
        ]}
        label="Example stacked"
      />,
    );
    expect(container.querySelectorAll('rect')).toHaveLength(4);
    expect(screen.getAllByText('Example bonus').length).toBeGreaterThan(0);
  });
});
