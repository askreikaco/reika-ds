import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NumberInput, formatLocaleNumber, parseLocaleNumber } from './NumberInput.js';

describe('parseLocaleNumber', () => {
  it('vi-VN: dots are group separators, so "1.234.567" is 1234567', () => {
    expect(parseLocaleNumber('1.234.567', 'vi-VN')).toEqual({ value: 1234567, valid: true });
  });

  it('en-US: commas are group separators and a dot is the decimal', () => {
    expect(parseLocaleNumber('1,234.5', 'en-US')).toEqual({ value: 1234.5, valid: true });
  });

  it('empty text is null and valid; spaces are ignored', () => {
    expect(parseLocaleNumber('   ', 'vi-VN')).toEqual({ value: null, valid: true });
    expect(parseLocaleNumber('1 000', 'vi-VN')).toEqual({ value: 1000, valid: true });
  });

  it('letters are invalid; a decimal is invalid in an integer format', () => {
    expect(parseLocaleNumber('12a', 'vi-VN').valid).toBe(false);
    expect(parseLocaleNumber('1,5', 'vi-VN', false).valid).toBe(false);
    expect(parseLocaleNumber('1,5', 'vi-VN', true)).toEqual({ value: 1.5, valid: true });
  });

  it('formats with the locale group separator', () => {
    expect(formatLocaleNumber(1234567, 'vi-VN', false)).toBe('1.234.567');
  });
});

describe('NumberInput', () => {
  it('vnd format: typing 1.234.567 reports 1234567, right-aligned input with the ₫ suffix', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Example amount" value={null} onChange={onChange} format="vnd" />);
    const input = screen.getByRole('textbox', { name: 'Example amount' });
    fireEvent.change(input, { target: { value: '1.234.567' } });
    expect(onChange).toHaveBeenLastCalledWith(1234567);
    expect(input.className).toContain('rds-number__input');
    expect(screen.getByText('₫')).toBeInTheDocument();
  });

  it('reformats on blur', () => {
    render(<NumberInput label="Example amount" value={1234567} onChange={() => {}} format="vnd" />);
    const input = screen.getByRole('textbox', { name: 'Example amount' });
    expect(input).toHaveValue('1,234,567');
    fireEvent.change(input, { target: { value: '7654321' } });
    fireEvent.blur(input);
    expect(input).toHaveValue('7,654,321');
  });

  // Each text is what the field holds after one more edit.
  const edits = (value: number | null, texts: string[]) => {
    const [onChange, onInvalid] = [vi.fn(), vi.fn()];
    render(<NumberInput label="Example amount" value={value} onChange={onChange} onInvalid={onInvalid} format="vnd" />);
    const input = screen.getByRole('textbox', { name: 'Example amount' });
    fireEvent.focus(input);
    for (const text of texts) fireEvent.change(input, { target: { value: text } });
    return { input, onChange, onInvalid, last: () => onChange.mock.lastCall?.[0] };
  };

  it.each([
    ['one digit more', ['950,0000'], 9_500_000],
    ['one digit less', ['950,00'], 95_000],
    ['a digit in the middle, then another', ['9510,000', '95120,000'], 95_120_000],
    ['all replaced', ['500000'], 500_000],
    ['all replaced by an amount with dots', ['5', '5.', '5.0', '5.00', '5.000'], 5_000],
  ])('vnd: %s in an amount with commas', (_name, texts, expected) => {
    const { input, last } = edits(950_000, texts);
    expect(last()).toBe(expected);
    fireEvent.blur(input);
    expect(input).toHaveValue(expected.toLocaleString('en-US'));
  });

  it.each([['1,5'], ['1,50,000'], ['95.0,000'], ['950,0,00'], ['1 5'], ['872 8']])('vnd: refuses %s in place of an amount', (text) => {
    const { onChange, onInvalid } = edits(950_000, [text]);
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it('vnd: the focus changes nothing in the text, so what is selected stays selected', () => {
    expect(edits(950_000, []).input).toHaveValue('950,000');
  });

  it('vnd: a pasted text is read as it is, also when it looks like an edit', () => {
    const { input, onChange, onInvalid } = edits(9_500, []);
    fireEvent.input(input, { target: { value: '9,5' }, inputType: 'insertFromPaste' });
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it('vnd: two pasted lines are two amounts, never one', () => {
    const { input, onChange, onInvalid } = edits(null, []);
    fireEvent.paste(input, { clipboardData: { getData: () => '1500000\n2500000\n' } });
    expect(input).toHaveValue('1500000 / 2500000');
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it('vnd: an unclear amount is refused with words, once the field is left', () => {
    const [onChange, onInvalid] = [vi.fn(), vi.fn()];
    render(<NumberInput label="Example amount" value={null} onChange={onChange} onInvalid={onInvalid} format="vnd" />);
    const input = screen.getByRole('textbox', { name: 'Example amount' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '1.5' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
    fireEvent.blur(input);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole amount, like 1,500,000');
    expect(input).toHaveValue('1.5');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('invalid text shows an error and does not report a number', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Example amount" value={null} onChange={onChange} format="vnd" />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Example amount' }), { target: { value: 'abc' } });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole amount, like 1,500,000');
  });

  it('min and max: an out-of-range number is reported with the range message', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Example amount" value={null} onChange={onChange} min={1} max={10} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Example amount' }), { target: { value: '11' } });
    expect(screen.getByRole('alert')).toHaveTextContent('from 1 to 10');
  });

  it('onInvalid says when the text is no number or out of range, and when that is over', () => {
    const onInvalid = vi.fn();
    const field = (value: number | null) => <NumberInput label="Example amount" value={value} onChange={() => {}} onInvalid={onInvalid} max={10} />;
    const { rerender } = render(field(null));
    const input = screen.getByRole('textbox', { name: 'Example amount' });
    fireEvent.change(input, { target: { value: '5tr' } });
    expect(onInvalid.mock.calls).toEqual([[true]]);
    fireEvent.change(input, { target: { value: '5' } });
    expect(onInvalid.mock.calls).toEqual([[true], [false]]);
    fireEvent.change(input, { target: { value: '11' } });
    expect(onInvalid).toHaveBeenLastCalledWith(true);
    // A new value from outside replaces the text and its message.
    rerender(field(7));
    expect(input).toHaveValue('7');
    expect(onInvalid).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
