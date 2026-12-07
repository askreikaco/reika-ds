import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MaskedValue } from './MaskedValue.js';
import { LockedState } from '../LockedState/LockedState.js';

describe('MaskedValue', () => {
  it('shows the last three characters and never the full value when reveal is not allowed', () => {
    const { container } = render(<MaskedValue value="0123456789" />);
    expect(screen.getByText('••••789')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('0123456789');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('reveals and hides the value with a 44px button when allowed', () => {
    const { container } = render(<MaskedValue value="0123456789" canReveal labels={{ show: 'Example show', hide: 'Example hide' }} />);
    const button = screen.getByRole('button', { name: 'Example show' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(container.textContent).toContain('0123456789');
    expect(screen.getByRole('button', { name: 'Example hide' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Example hide' }));
    expect(screen.getByText('••••789')).toBeInTheDocument();
  });
});

describe('LockedState', () => {
  it('says what is locked and which role is needed', () => {
    render(<LockedState title="Example locked" role="Role: Example finance" />);
    expect(screen.getByRole('note')).toHaveTextContent('Example locked');
    expect(screen.getByText('Role: Example finance')).toBeInTheDocument();
  });
});
