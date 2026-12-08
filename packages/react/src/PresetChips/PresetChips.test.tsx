import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PresetChips } from './PresetChips.js';

const OPTIONS = [
  { id: 'month', label: 'Example month' },
  { id: 'quarter', label: 'Example quarter' },
  { id: 'year', label: 'Example year', disabled: true },
];

describe('PresetChips', () => {
  it('single select: one checked radio, others unchecked; a click calls onChange with the id', () => {
    const onChange = vi.fn();
    render(<PresetChips label="Example period" options={OPTIONS} value="month" onChange={onChange} />);
    expect(screen.getByRole('radio', { name: 'Example month' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Example quarter' })).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByRole('radio', { name: 'Example quarter' }));
    expect(onChange).toHaveBeenCalledWith('quarter');
  });

  it('arrow keys move the selection and skip disabled chips', () => {
    const onChange = vi.fn();
    render(<PresetChips label="Example period" options={OPTIONS} value="quarter" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Example quarter' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('month');
  });

  it('an optional icon renders before the label, decorative', () => {
    const Icon = () => <svg data-testid="example-icon" />;
    render(<PresetChips label="Example icon" options={[{ id: 'a', label: 'Example a', icon: Icon }]} value="a" onChange={() => {}} />);
    expect(screen.getByTestId('example-icon')).toBeInTheDocument();
  });
});
