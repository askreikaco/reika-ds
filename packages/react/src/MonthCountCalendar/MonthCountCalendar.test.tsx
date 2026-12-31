import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MonthCountCalendar, monthCells, isoDate } from './MonthCountCalendar.js';

describe('monthCells', () => {
  it('pads the first week Monday-first: 1 Dec 2026 is a Tuesday, so one leading blank', () => {
    const cells = monthCells(2026, 12);
    expect(cells[0]).toBeNull();
    expect(cells[1]).toBe(1);
    expect(cells.length % 7).toBe(0);
    expect(cells.filter((c) => c !== null)).toHaveLength(31);
  });

  it('isoDate pads month and day', () => {
    expect(isoDate(2026, 3, 9)).toBe('2026-03-09');
  });
});

describe('MonthCountCalendar', () => {
  it('controlled month: shows the given month and calls onMonthChange from prev and next', () => {
    const onMonthChange = vi.fn();
    render(<MonthCountCalendar label="Example calendar" year={2026} month={1} onMonthChange={onMonthChange} locale="en" />);
    expect(screen.getByText('January 2026')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(onMonthChange).toHaveBeenLastCalledWith(2025, 12);
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(onMonthChange).toHaveBeenLastCalledWith(2026, 2);
  });

  it('count badges: one per series on the day, and the day label names the counts', () => {
    const { container } = render(
      <MonthCountCalendar
        label="Example counts"
        year={2026}
        month={12}
        counts={{ '2026-12-03': { a: 2, b: 1 }, '2026-12-04': { a: 1 } }}
        selected="2026-12-03"
        locale="en"
      />,
    );
    expect(container.querySelectorAll('.rds-mcal__badge--a')).toHaveLength(2);
    expect(container.querySelectorAll('.rds-mcal__badge--b')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '2026-12-03, 2 Series A, 1 Series B' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('a mark is the frame of series b without a number; a count goes first', () => {
    const { container } = render(
      <MonthCountCalendar
        label="Example marks"
        year={2026}
        month={12}
        counts={{ '2026-12-03': { mark: true }, '2026-12-04': { a: 2, mark: true }, '2026-12-05': { b: 3, mark: true } }}
        labels={{ seriesA: 'Off', seriesB: 'Holiday' }}
        locale="en"
      />,
    );
    const marks = container.querySelectorAll('.rds-mcal__badge--mark');
    expect(marks).toHaveLength(2);
    expect(marks[0]).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: '2026-12-03, Holiday' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2026-12-04, 2 Off, Holiday' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2026-12-05, 3 Holiday' })).toBeInTheDocument();
  });

  it('selecting a day calls onSelect with its ISO date', () => {
    const onSelect = vi.fn();
    render(<MonthCountCalendar label="Example select" year={2026} month={12} selected="2026-12-01" onSelect={onSelect} locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: /2026-12-10/ }));
    expect(onSelect).toHaveBeenCalledWith('2026-12-10');
  });
});
