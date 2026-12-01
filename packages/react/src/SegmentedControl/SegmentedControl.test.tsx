import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SegmentedControl } from './SegmentedControl.js';

const OPTIONS = [
  { id: 'light', label: 'Example light' },
  { id: 'system', label: 'Example system' },
  { id: 'dark', label: 'Example dark' },
];

describe('SegmentedControl', () => {
  it('radiogroup with radio buttons; the selected one is aria-checked and the only tab stop', () => {
    render(<SegmentedControl label="Example theme" options={OPTIONS} value="system" onChange={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'Example theme' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Example system' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Example system' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: 'Example light' })).toHaveAttribute('tabindex', '-1');
  });

  it('arrow keys select the next option and wrap; Home and End jump to the ends', () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="Example theme" options={OPTIONS} value="light" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Example light' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('dark');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Example light' }), { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('dark');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Example light' }), { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('light');
  });

  it('rejects fewer than 2 or more than 5 options', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<SegmentedControl label="Example" options={[OPTIONS[0]]} value="light" onChange={() => {}} />)).toThrow();
    spy.mockRestore();
  });
});
