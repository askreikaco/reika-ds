import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { OtpInput, type OtpInputProps } from './OtpInput.js';

const field = () => screen.getByRole('textbox', { name: 'Example code' }) as HTMLInputElement;
const paste = (text: string) => fireEvent.paste(field(), { clipboardData: { getData: () => text } });

function Live({ start = '', ...props }: Partial<OtpInputProps> & { start?: string }) {
  const [code, setCode] = useState(start);
  return <OtpInput label="Example code" value={code} onChange={setCode} {...props} />;
}

describe('OtpInput', () => {
  it('is one numeric field over the boxes, and the phone can fill it', () => {
    const { container } = render(<Live start="123" />);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(field()).toHaveAttribute('autocomplete', 'one-time-code');
    expect(field()).toHaveAttribute('inputmode', 'numeric');
    // The browser would cut "123 456" to "123 45".
    expect(field()).not.toHaveAttribute('maxlength');
    expect([...container.querySelectorAll('.rds-otp__box')].map((box) => box.textContent)).toEqual(['1', '2', '3', '', '', '']);
    for (const [offered, code] of [['654321', '654321'], ['123 456', '123456']]) {
      fireEvent.change(field(), { target: { value: offered } });
      expect(field().value).toBe(code);
    }
  });

  it.each(['123456', '123 456', ' 123-456\n', '12 34-56', 'Your code is 123 456.'])('takes the code out of a pasted "%s"', (text) => {
    render(<Live start="99" />);
    paste(text);
    expect(field().value).toBe('123456');
  });

  it('a pasted part goes behind what is there; a text without digits changes nothing', () => {
    render(<Live start="12" />);
    paste('34');
    expect(field().value).toBe('1234');
    paste('hello');
    expect(field().value).toBe('1234');
  });

  it('typing: digits only, no more than fit, and delete takes the last one', () => {
    render(<Live start="12" />);
    fireEvent.change(field(), { target: { value: '12x' } });
    expect(field().value).toBe('12');
    fireEvent.change(field(), { target: { value: '123' } });
    expect(field().value).toBe('123');
    fireEvent.change(field(), { target: { value: '12' } });
    expect(field().value).toBe('12');
    paste('123456');
    fireEvent.change(field(), { target: { value: '1234567' } });
    expect(field().value).toBe('123456');
  });

  it('single field: the same rules', () => {
    render(<Live variant="single" />);
    expect(field()).toHaveAttribute('autocomplete', 'one-time-code');
    paste('123 456');
    expect(field().value).toBe('123456');
  });

  it('an error is announced and marks the field', () => {
    render(<Live error="Example wrong code" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Example wrong code');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
  });
});
