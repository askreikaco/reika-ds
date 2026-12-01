import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PasswordInput } from './PasswordInput.js';

describe('PasswordInput', () => {
  it('hides the text by default; the toggle reports aria-pressed and shows the text', () => {
    render(<PasswordInput label="Example password" value="secret" onChange={() => {}} />);
    const input = screen.getByLabelText('Example password');
    expect(input).toHaveAttribute('type', 'password');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('typing reports the value', () => {
    const onChange = vi.fn();
    render(<PasswordInput label="Example password" value="" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Example password'), { target: { value: 'abc' } });
    expect(onChange).toHaveBeenCalledWith('abc');
  });
});
