import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { RatingBars, RatingInput, ScoreBadge } from './Rating.js';

describe('RatingBars', () => {
  it('one row per criterion with label, value and a fill class for the value', () => {
    const { container } = render(
      <RatingBars label="Example ratings" criteria={[{ id: 'a', label: 'Example A', value: 4 }, { id: 'b', label: 'Example B', value: 2 }, { id: 'c', label: 'Example C' }]} />,
    );
    const list = screen.getByRole('list', { name: 'Example ratings' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(container.querySelector('.rds-rating-bars__fill--4')).not.toBeNull();
    expect(container.querySelector('.rds-rating-bars__fill--2')).not.toBeNull();
    expect(container.querySelector('.rds-rating-bars__fill--0')).not.toBeNull();
    expect(screen.getByText('Example A')).toBeInTheDocument();
    expect(screen.getByText('4.0 / 5')).toBeInTheDocument();
  });

  it('shows an average of 4.5 as "4.5", not "5"', () => {
    render(<RatingBars label="Half" criteria={[{ id: 'h', label: 'Example H', value: 4.5 }]} />);
    expect(screen.getByText('4.5 / 5')).toBeInTheDocument();
  });

  it('clamps values to 0-5 and rounds', () => {
    const { container } = render(<RatingBars criteria={[{ id: 'a', label: 'x', value: 9 }, { id: 'b', label: 'y', value: 2.6 }]} />);
    expect(container.querySelector('.rds-rating-bars__fill--5')).not.toBeNull();
    expect(container.querySelector('.rds-rating-bars__fill--3')).not.toBeNull();
  });
});

describe('ScoreBadge', () => {
  it('shows one decimal and the scale; the accessible name carries the label', () => {
    render(<ScoreBadge score={4.25} label="Overall" />);
    expect(screen.getByRole('img', { name: '4.3 of 5, Overall' })).toHaveTextContent('4.3');
  });

  it('missing score shows a dash', () => {
    render(<ScoreBadge score={Number.NaN} />);
    expect(screen.getByRole('img', { name: '– of 5' })).toBeInTheDocument();
  });
});

describe('RatingInput', () => {
  const criteria = [{ id: 'a', label: 'Example A' }, { id: 'b', label: 'Example B' }];

  it('renders a radiogroup per criterion with five 1-5 radios', () => {
    render(<RatingInput name="r" criteria={criteria} />);
    const groups = screen.getAllByRole('radiogroup');
    expect(groups).toHaveLength(2);
    expect(within(groups[0]).getAllByRole('radio')).toHaveLength(5);
    expect(within(groups[0]).getByRole('radio', { name: '3' })).toBeInTheDocument();
  });

  it('selecting a segment calls onChange with the criterion id and value', () => {
    const onChange = vi.fn();
    render(<RatingInput criteria={criteria} value={{ a: 2 }} onChange={onChange} />);
    const groups = screen.getAllByRole('radiogroup');
    expect(within(groups[0]).getByRole('radio', { name: '2' })).toBeChecked();
    fireEvent.click(within(groups[1]).getByRole('radio', { name: '5' }));
    expect(onChange).toHaveBeenCalledWith('b', 5);
  });

  it('segments are named per criterion so the native radio group is separate', () => {
    render(<RatingInput name="rv" criteria={criteria} />);
    const first = screen.getAllByRole('radio')[0] as HTMLInputElement;
    const last = screen.getAllByRole('radio')[9] as HTMLInputElement;
    expect(first.name).toBe('rv-a');
    expect(last.name).toBe('rv-b');
  });
});
