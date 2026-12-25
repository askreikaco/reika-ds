import { describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  // One edit as the browser tells it: what is in the field after it, with the caret, how it came there and what was put in.
  const field = (value: number | null) => {
    const [onChange, onInvalid] = [vi.fn(), vi.fn()];
    render(<NumberInput label="Example amount" value={value} onChange={onChange} onInvalid={onInvalid} format="vnd" />);
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Example amount' });
    act(() => input.focus());
    const edit = (from: number, to: number, data: string, inputType = data === '' ? 'deleteContentBackward' : 'insertText') => {
      const next = input.value.slice(0, from) + data + input.value.slice(to);
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      set?.call(input, next);
      input.setSelectionRange(from + data.length, from + data.length);
      act(() => void input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data: data === '' ? null : data })));
    };
    const type = (keys: string) => [...keys].forEach((key) => edit(input.selectionStart ?? 0, input.selectionEnd ?? 0, key));
    const back = (times = 1) => Array.from({ length: times }).forEach(() => edit((input.selectionStart ?? 0) - (input.selectionStart === input.selectionEnd ? 1 : 0), input.selectionEnd ?? 0, ''));
    const at = (from: number, to = from) => input.setSelectionRange(from, to);
    const paste = (text: string, how: 'paste' | 'drop' = 'paste') => {
      const transfer = { getData: () => text };
      const goesOn = how === 'paste' ? fireEvent.paste(input, { clipboardData: transfer }) : fireEvent.drop(input, { dataTransfer: transfer });
      if (goesOn) edit(input.selectionStart ?? 0, input.selectionEnd ?? 0, text.trim(), how === 'paste' ? 'insertFromPaste' : 'insertFromDrop');
    };
    return { input, onChange, onInvalid, type, back, at, paste, edit, last: () => onChange.mock.lastCall?.[0] };
  };

  it('vnd: the commas follow every key, and so does the caret', () => {
    const { input, type, back, at, edit, last } = field(null);
    type('1500000');
    expect([input.value, last()]).toEqual(['1,500,000', 1_500_000]);
    back(5);
    expect([input.value, last()]).toEqual(['15', 15]);
    type('0000');
    at(1);
    type('2');
    expect([input.value, input.selectionStart, last()]).toEqual(['1,250,000', 3, 1_250_000]);
    // Backspace and Delete at a comma go past it.
    at(2);
    back();
    expect([input.value, input.selectionStart]).toEqual(['1,250,000', 1]);
    edit(1, 2, '', 'deleteContentForward');
    expect([input.value, input.selectionStart]).toEqual(['1,250,000', 2]);
  });

  it('vnd: what is left of an amount is never read as another one than it shows', () => {
    const { input, type, back, at, last } = field(1_500_000);
    at(9);
    back(6);
    type('5');
    expect([input.value, last()]).toEqual(['15', 15]);
    at(0, 2);
    type('1000');
    at(1);
    back();
    type('2');
    expect([input.value, last()]).toEqual(['2,000', 2_000]);
  });

  it('vnd: the focus changes nothing in the text, so what is selected stays selected', () => {
    const { input, at, type, last } = field(950_000);
    expect(input).toHaveValue('950,000');
    at(0, 7);
    type('500000');
    expect([input.value, last()]).toEqual(['500,000', 500_000]);
  });

  it.each(['1,500,000', '1.500.000', '1 500 000'])('vnd: typed key by key, %s is 1,500,000', (keys) => {
    const { input, type, at, last, onInvalid } = field(950_000);
    at(0, 7);
    type(keys);
    expect(last()).toBe(1_500_000);
    expect(onInvalid).toHaveBeenLastCalledWith(false);
    fireEvent.blur(input);
    expect(input).toHaveValue('1,500,000');
  });

  it.each(['1,5', '1.5', '872.8', '1 5', '1,23,456'])('vnd: refuses %s, typed, pasted, dropped or put in at once', (text) => {
    for (const how of ['type', 'paste', 'drop', 'insertText', 'insertReplacementText']) {
      const { input, type, at, paste, edit, onInvalid } = field(9_500);
      at(0, 5);
      if (how === 'type') type(text);
      else if (how === 'paste' || how === 'drop') paste(text, how);
      else edit(0, 5, text, how);
      const shown = how.startsWith('insert') ? text.replace(' ', ' / ') : text;
      expect([how, input.value, onInvalid.mock.lastCall]).toEqual([how, shown, [true]]);
      cleanup();
    }
  });

  it('vnd: a part of the amount that looks like an amount is refused when it comes at once', () => {
    const { input, paste, at, onChange, onInvalid } = field(9_500);
    at(0, 5);
    paste('9,5');
    expect(input).toHaveValue('9,5');
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it('vnd: after typed commas one more digit is one more digit', () => {
    const { input, type, last } = field(null);
    type('1,5000');
    expect([input.value, last()]).toEqual(['15,000', 15_000]);
  });

  it('vnd: digits can be pasted into an amount; a pasted amount replaces it', () => {
    const { input, paste, at, last } = field(950_000);
    at(7);
    paste('0');
    expect([input.value, last()]).toEqual(['9,500,000', 9_500_000]);
    at(0, 9);
    paste('872.812.345 ₫');
    expect(last()).toBe(872_812_345);
  });

  it.each(['paste', 'drop'] as const)('vnd: two lines are two amounts, never one: %s', (how) => {
    const { input, paste, onChange, onInvalid } = field(null);
    paste('100\n500\n', how);
    expect(input).toHaveValue('100 / 500');
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it('vnd: two amounts sent as typed text at once are refused as well', () => {
    const { input, edit, onChange, onInvalid } = field(null);
    edit(0, 0, '100 500');
    expect(input).toHaveValue('100 / 500');
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenLastCalledWith(true);
  });

  it.each(['1,500,000₫', '1.500.000₫', '1,500,000 ₫'])('vnd: a sign behind the amount never hides another amount: %s', (text) => {
    const { input, paste, back, at, last, onInvalid } = field(null);
    paste(text);
    expect(last()).toBe(1_500_000);
    at(input.value.replace(/\s?₫$/, '').length);
    back(2);
    const shown = input.value;
    fireEvent.blur(input);
    // Either it is refused, or the field shows the amount it holds, before and after it is left.
    if (onInvalid.mock.lastCall?.[0] !== true) expect([shown, input.value, last()]).toEqual(['15,000', '15,000', 15_000]);
  });

  it('vnd: a typed sign is taken away, the field has its own', () => {
    const { input, type, last } = field(950);
    input.setSelectionRange(3, 3);
    type('₫');
    expect([input.value, last() ?? 950]).toEqual(['950', 950]);
  });

  it.each(['paste', 'drop'] as const)('vnd: an amount copied from a screen, a sheet or a bank can be brought in: %s', (how) => {
    for (const text of ['872,812,345 ₫', '872,812,345\u00a0₫', '872.812.345 ₫', '872 812 345', '872,812,345₫', '872812345']) {
      const { input, at, paste, last, onInvalid } = field(9_500);
      at(0, 5);
      paste(text, how);
      expect([text, last(), onInvalid.mock.lastCall?.[0] ?? false]).toEqual([text, 872_812_345, false]);
      fireEvent.blur(input);
      expect(input).toHaveValue('872,812,345');
      cleanup();
    }
  });

  it('vnd: an amount with its sign put in at once is read', () => {
    const { edit, last } = field(null);
    edit(0, 0, '1,500,000 ₫');
    expect(last()).toBe(1_500_000);
  });

  it('vnd: a sign that a keyboard brought is not forgotten when its last word is empty', () => {
    const { input, onInvalid } = field(1_500_000);
    compose(input, ['1,5'], 0, 9, '');
    expect([input.value, onInvalid.mock.lastCall]).toEqual(['1,5', [true]]);
  });

  it('vnd: an amount from outside ends what a keyboard was composing', () => {
    const [onChange, onInvalid] = [vi.fn(), vi.fn()];
    const at = (value: number) => <NumberInput label="Example amount" value={value} onChange={onChange} onInvalid={onInvalid} format="vnd" />;
    const { rerender } = render(at(1_500));
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Example amount' });
    fireEvent.focus(input);
    fireEvent.compositionStart(input);
    rerender(at(7_000_000));
    fireEvent.change(input, { target: { value: '70000000' } });
    expect(input).toHaveValue('70,000,000');
    expect(onChange).toHaveBeenLastCalledWith(70_000_000);
  });

  // A phone keyboard, dictation or a suggestion: it writes its text again and again in one place until it is done.
  const compose = (input: HTMLInputElement, steps: string[], from = input.value.length, to = from, end = steps[steps.length - 1] ?? '') => {
    const [head, tail] = [input.value.slice(0, from), input.value.slice(to)];
    const tell = (type: string, data: string) => act(() => void input.dispatchEvent(new CompositionEvent(type, { bubbles: true, data })));
    tell('compositionstart', '');
    for (const data of steps) {
      // The text under the keyboard is still its own: nobody changed it.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, head + data + tail);
      input.setSelectionRange(from + data.length, from + data.length);
      act(() => void input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data, isComposing: true })));
      expect(input.value).toBe(head + data + tail);
    }
    tell('compositionend', end);
  };

  it('vnd: a composing keyboard keeps its text until it is done, then the commas come', () => {
    const { input, last, onInvalid } = field(null);
    compose(input, ['1', '15', '150', '1500', '15000']);
    expect([input.value, input.selectionStart, last()]).toEqual(['15,000', 6, 15_000]);
    compose(input, ['0']);
    expect([input.value, last()]).toEqual(['150,000', 150_000]);
    compose(input, ['2'], 0, 3);
    expect([input.value, last()]).toEqual(['2,000', 2_000]);
    expect(onInvalid.mock.lastCall?.[0] ?? false).toBe(false);
  });

  it('vnd: while a keyboard composes, an amount that does not stand there as it is counts as not finished', () => {
    const { input, onChange, onInvalid } = field(1_500);
    act(() => void input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' })));
    fireEvent.change(input, { target: { value: '1,5000' } });
    expect([input.value, onInvalid.mock.lastCall]).toEqual(['1,5000', [true]]);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['the same amount behind it', 1_500, 5, 5, '1,500'],
    ['a part of it', 1_500, 2, 5, '1,5'],
    ['all of it', 1_500_000, 0, 9, '1,5'],
    ['all of it, one sign too many', 1_500, 0, 5, '1,5000'],
    ['two amounts', 9_500, 0, 5, '100 500'],
  ])('vnd: dictated text with signs is read as it stands or refused: %s', (_what, value, from, to, text) => {
    const { input, onInvalid } = field(value);
    compose(input, [text], from, to);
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
