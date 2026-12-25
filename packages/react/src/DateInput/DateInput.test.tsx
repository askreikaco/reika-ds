import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DateInput, parseDisplayDate } from './DateInput.js';

describe('parseDisplayDate', () => {
  it('accepts a real dd/mm/yyyy date and returns yyyy-mm-dd', () => {
    expect(parseDisplayDate('01/02/2026')).toEqual({ iso: '2026-02-01', error: null });
  });

  it('rejects text that is not dd/mm/yyyy', () => {
    expect(parseDisplayDate('1/2/2026').error).toBe('format');
    expect(parseDisplayDate('2026-02-01').error).toBe('format');
  });

  it('rejects a day that does not exist (31/02, leap years)', () => {
    expect(parseDisplayDate('31/02/2026').error).toBe('invalid');
    expect(parseDisplayDate('29/02/2027').error).toBe('invalid');
    expect(parseDisplayDate('29/02/2028').iso).toBe('2028-02-29');
  });

  it('rejects dates outside min and max', () => {
    expect(parseDisplayDate('01/01/1990', '2000-01-01').error).toBe('range');
    expect(parseDisplayDate('01/01/2030', undefined, '2029-12-31').error).toBe('range');
  });
});

describe('DateInput', () => {
  it('a valid date is reported as yyyy-mm-dd', () => {
    const onChange = vi.fn();
    render(<DateInput label="Example date" value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Example date' }), { target: { value: '01/02/2026' } });
    expect(onChange).toHaveBeenLastCalledWith('2026-02-01');
  });

  it('a non-existent day shows an error on blur and reports nothing', () => {
    const onChange = vi.fn();
    render(<DateInput label="Example date" value="" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Example date' });
    fireEvent.change(input, { target: { value: '31/02/2026' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalledWith('2026-02-31');
    expect(screen.getByRole('alert')).toHaveTextContent('This date does not exist');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('native picker fallback is a date input with an accessible name', () => {
    render(<DateInput label="Example date" value="2026-02-01" onChange={() => {}} />);
    expect(screen.getByLabelText('Pick a date')).toHaveAttribute('type', 'date');
  });

  it('auto value is read-only until "Change date", and "Use automatic date" restores it', () => {
    const onChange = vi.fn();
    render(<DateInput label="Example date" value="" onChange={onChange} auto={{ value: '2000-05-06', note: 'Example derived' }} />);
    const input = screen.getByRole('textbox', { name: 'Example date' });
    expect(input).toHaveValue('06/05/2000');
    expect(input).toHaveAttribute('readonly');
    expect(screen.getByText('Example derived')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Change date' }));
    expect(input).not.toHaveAttribute('readonly');
    fireEvent.click(screen.getByRole('button', { name: 'Use automatic date' }));
    expect(onChange).toHaveBeenLastCalledWith('2000-05-06');
  });

  it('extras slot renders under the field', () => {
    render(<DateInput label="Example date" value="" onChange={() => {}} extras={<span>Example lunar toggle</span>} />);
    expect(screen.getByText('Example lunar toggle')).toBeInTheDocument();
  });

  it('onInvalid says when the text cannot be read, already while typing, and when that is over', () => {
    const onInvalid = vi.fn();
    const { unmount } = render(<DateInput label="Example date" value="2026-02-01" onChange={() => {}} onInvalid={onInvalid} />);
    const input = screen.getByRole('textbox', { name: 'Example date' });
    expect(onInvalid).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '31.12.2028' } });
    expect(onInvalid.mock.calls).toEqual([[true]]);
    fireEvent.change(input, { target: { value: '01/02/2026' } });
    expect(onInvalid.mock.calls).toEqual([[true], [false]]);
    fireEvent.change(input, { target: { value: '31/02/2026' } });
    fireEvent.change(input, { target: { value: '' } });
    expect(onInvalid.mock.calls).toEqual([[true], [false], [true], [false]]);
    fireEvent.change(input, { target: { value: '1' } });
    unmount();
    expect(onInvalid).toHaveBeenLastCalledWith(false);
  });

  it('onInvalid stays quiet for a value from outside that is out of range', () => {
    const onInvalid = vi.fn();
    render(<DateInput label="Example date" value="2020-02-01" min="2026-01-01" onChange={() => {}} onInvalid={onInvalid} />);
    expect(onInvalid).not.toHaveBeenCalled();
  });
});
