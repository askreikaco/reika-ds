import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { parseTime, TimeInput } from './TimeInput.js';

describe('parseTime', () => {
  it.each([
    ['18:30', '18:30'],
    ['18.30', '18:30'],
    ['18h30', '18:30'],
    ['18h', '18:00'],
    ['1830', '18:30'],
    ['830', '08:30'],
    ['8:05', '08:05'],
    ['18', '18:00'],
    ['0', '00:00'],
    [' 9:00 ', '09:00'],
  ])('%s is %s', (text, time) => {
    expect(parseTime(text)).toEqual({ time, error: null });
  });

  it.each(['24:00', '18:60', '18:', '18:3', '1875', 'noon', '6:30 PM', '18300'])('%s is not a time', (text) => {
    expect(parseTime(text)).toEqual({ time: null, error: 'format' });
  });

  it('empty, and outside min and max', () => {
    expect(parseTime('').error).toBe('empty');
    expect(parseTime('07:00', '08:00').error).toBe('range');
    expect(parseTime('19:00', undefined, '18:00').error).toBe('range');
  });
});

function Field({ start = '', onChange = () => {}, max }: { start?: string; onChange?: (time: string) => void; max?: string }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <TimeInput label="Example time" value={value} max={max} onChange={(time) => { setValue(time); onChange(time); }} />
      <output>{value || 'no value'}</output>
      <button type="button" onClick={() => setValue('07:15')}>Set</button>
    </>
  );
}

const input = () => screen.getByRole('textbox', { name: 'Example time' });
const type = (value: string) => fireEvent.change(input(), { target: { value } });

describe('TimeInput', () => {
  it('digits alone are written as a time on leaving the field', () => {
    render(<Field />);
    type('830');
    expect(screen.getByRole('status')).toHaveTextContent('no value');
    fireEvent.blur(input());
    expect(input()).toHaveValue('08:30');
    expect(screen.getByRole('status')).toHaveTextContent('08:30');
  });

  it('Enter finishes the time too, before the form is sent', () => {
    render(<Field />);
    type('9');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(screen.getByRole('status')).toHaveTextContent('09:00');
  });

  it('while the text is unfinished the old time is not kept as the value, and the text stays', () => {
    render(<Field start="18:30" />);
    type('18');
    expect(input()).toHaveValue('18');
    expect(screen.getByRole('status')).toHaveTextContent('no value');
    type('18:45');
    expect(screen.getByRole('status')).toHaveTextContent('18:45');
  });

  it('a wrong time shows an error and has no value', () => {
    const onChange = vi.fn();
    render(<Field start="18:30" onChange={onChange} />);
    type('25:00');
    fireEvent.blur(input());
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(screen.getByRole('alert')).toHaveTextContent('Use 24 hours');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveValue('25:00');
  });

  it('outside max says so', () => {
    render(<Field max="18:00" />);
    type('19:00');
    fireEvent.blur(input());
    expect(screen.getByRole('alert')).toHaveTextContent('outside the allowed range');
  });

  it('a value set from outside replaces the text and clears the error', () => {
    render(<Field />);
    type('99');
    fireEvent.blur(input());
    fireEvent.click(screen.getByRole('button', { name: 'Set' }));
    expect(input()).toHaveValue('07:15');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
