import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeChoice } from './ThemeChoice.js';

const labels = { legend: 'Example theme', system: 'Example system', light: 'Example light', dark: 'Example dark' };

describe('ThemeChoice', () => {
  it('lists the three choices under the group name and reports the picked value', () => {
    const onChange = vi.fn();
    const { container } = render(<ThemeChoice value="system" onChange={onChange} labels={labels} />);
    expect(container.querySelector('[aria-label="Example theme"]')).toBeInTheDocument();
    expect(screen.getByText('Example system')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Example dark'));
    expect(onChange).toHaveBeenLastCalledWith('dark');
  });
});
