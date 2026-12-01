import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeChoice } from './ThemeChoice.js';

const labels = { legend: 'Example theme', system: 'Example system', light: 'Example light', dark: 'Example dark' };

describe('ThemeChoice', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
  });

  it('lists the three choices under the group name and reports the picked value', () => {
    const onChange = vi.fn();
    const { container } = render(<ThemeChoice value="system" onChange={onChange} labels={labels} apply={false} />);
    expect(container.querySelector('legend')).toHaveTextContent('Example theme');
    expect(screen.getByText('Example system')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Example dark'));
    expect(onChange).toHaveBeenLastCalledWith('dark');
  });

  it('applies the theme: data-theme and the Carbon theme class; system removes both', () => {
    const { rerender } = render(<ThemeChoice value="dark" onChange={() => {}} labels={labels} />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveClass('cds--g100');
    rerender(<ThemeChoice value="light" onChange={() => {}} labels={labels} />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement).toHaveClass('cds--g10');
    expect(document.documentElement).not.toHaveClass('cds--g100');
    rerender(<ThemeChoice value="system" onChange={() => {}} labels={labels} />);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(document.documentElement).not.toHaveClass('cds--g10');
  });

  it('does not touch the page when apply is false', () => {
    render(<ThemeChoice value="dark" onChange={() => {}} labels={labels} apply={false} />);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });
});
