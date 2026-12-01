import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Checkbox } from './Checkbox.js';

describe('Checkbox', () => {
  it('a row: label is the accessible name, helper is the description, click reports the new state', () => {
    const onChange = vi.fn();
    render(<Checkbox label="Example terms" helper="Example helper" checked={false} onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Example terms' });
    expect(box).toHaveAccessibleDescription('Example helper');
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('error: alert text and aria-invalid', () => {
    render(<Checkbox label="Example terms" checked={false} onChange={() => {}} error="Example must agree" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Example must agree');
  });
});
