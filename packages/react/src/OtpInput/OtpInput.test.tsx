import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { OtpInput } from './OtpInput.js';

describe('OtpInput', () => {
  it('six numeric boxes; the first carries autocomplete one-time-code', () => {
    render(<OtpInput label="Example code" value="" onChange={() => {}} />);
    const boxes = screen.getAllByRole('textbox');
    expect(boxes).toHaveLength(6);
    expect(boxes[0]).toHaveAttribute('autocomplete', 'one-time-code');
    expect(boxes[0]).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByRole('group', { name: 'Example code' })).toBeInTheDocument();
  });

  it('paste fills every box from the focused one', () => {
    const onChange = vi.fn();
    render(<OtpInput label="Example code" value="" onChange={onChange} />);
    const boxes = screen.getAllByRole('textbox');
    fireEvent.paste(boxes[0], { clipboardData: { getData: () => '12 34-56' } });
    expect(onChange).toHaveBeenLastCalledWith('123456');
  });

  it('paste with a value shows all digits in the boxes', () => {
    render(<OtpInput label="Example code" value="123456" onChange={() => {}} />);
    expect(screen.getAllByRole('textbox').map((b) => (b as HTMLInputElement).value).join('')).toBe('123456');
  });

  it('typing a digit reports the new code; non-digits are ignored', () => {
    const onChange = vi.fn();
    render(<OtpInput label="Example code" value="12" onChange={onChange} />);
    const boxes = screen.getAllByRole('textbox');
    fireEvent.change(boxes[2], { target: { value: 'x' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(boxes[2], { target: { value: '9' } });
    expect(onChange).toHaveBeenLastCalledWith('129');
  });

  it('single field fallback: one input, numeric, one-time-code, max length', () => {
    const onChange = vi.fn();
    render(<OtpInput label="Example code" value="" onChange={onChange} variant="single" />);
    const input = screen.getByRole('textbox', { name: 'Example code' });
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input).toHaveAttribute('maxlength', '6');
    fireEvent.change(input, { target: { value: '98765' } });
    expect(onChange).toHaveBeenLastCalledWith('98765');
  });

  it('error is announced and marks every box invalid', () => {
    render(<OtpInput label="Example code" value="" onChange={() => {}} error="Example wrong code" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Example wrong code');
    screen.getAllByRole('textbox').forEach((box) => expect(box).toHaveAttribute('aria-invalid', 'true'));
  });
});
