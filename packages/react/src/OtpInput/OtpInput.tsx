import { useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { WarningFilled } from '@carbon/icons-react';

export interface OtpInputLabels {
  /** Accessible name of one box. Receives the 1-based position and the total. */
  digit?: (position: number, total: number) => string;
}

const DEFAULT_DIGIT = (position: number, total: number) => `Digit ${position} of ${total}`;

export interface OtpInputProps {
  label: string;
  /** Digits entered so far. */
  value: string;
  onChange: (code: string) => void;
  /** Number of digits. Default 6. */
  length?: number;
  /** boxes: one box per digit. single: one field (fallback for layouts that cannot show boxes). */
  variant?: 'boxes' | 'single';
  helper?: string;
  error?: string;
  disabled?: boolean;
  labels?: OtpInputLabels;
}

const onlyDigits = (text: string) => text.replace(/\D/g, '');

// Numeric one-time code. Boxes accept one digit each, move focus on entry and back on Backspace, and a paste fills
// every box from the focused one. The first box carries autocomplete="one-time-code" so the OS can fill the code.
export function OtpInput({ label, value, onChange, length = 6, variant = 'boxes', helper, error, disabled = false, labels }: OtpInputProps) {
  const id = useId();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digitLabel = labels?.digit ?? DEFAULT_DIGIT;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, helper && !error ? helperId : null].filter(Boolean).join(' ') || undefined;
  const code = onlyDigits(value).slice(0, length);

  const focus = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(index, length - 1))];
    target?.focus();
    target?.select();
  };

  const setCode = (next: string) => onChange(next.slice(0, length));

  const handleChange = (index: number, raw: string) => {
    const digit = onlyDigits(raw).slice(-1);
    if (!digit) return;
    // Digits fill from the left: a box past the last entered digit is not reachable yet.
    if (index > code.length) return;
    setCode(code.slice(0, index) + digit + code.slice(index + 1));
    if (index + 1 < length) focus(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (index < code.length) {
        setCode(code.slice(0, index) + code.slice(index + 1));
      } else if (index > 0) {
        setCode(code.slice(0, index - 1) + code.slice(index));
        focus(index - 1);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const digits = onlyDigits(event.clipboardData.getData('text'));
    event.preventDefault();
    if (!digits) return;
    const next = (code.slice(0, index) + digits).slice(0, length);
    setCode(next);
    focus(Math.min(next.length, length - 1));
  };

  const status = error ? (
    <p id={errorId} className="rds-otp__error" role="alert">
      <WarningFilled size={16} aria-hidden="true" /> <span>{error}</span>
    </p>
  ) : helper ? (
    <p id={helperId} className="rds-otp__helper">
      {helper}
    </p>
  ) : null;

  if (variant === 'single') {
    return (
      <div className="rds-otp rds-otp--single">
        <label className="rds-otp__label" htmlFor={id}>
          {label}
        </label>
        <input
          id={id}
          className="rds-otp__single"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          value={code}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => setCode(onlyDigits(event.target.value))}
        />
        {status}
      </div>
    );
  }

  return (
    <div className="rds-otp">
      <span className="rds-otp__label" id={`${id}-label`}>
        {label}
      </span>
      <div className="rds-otp__boxes" role="group" aria-labelledby={`${id}-label`}>
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(node) => {
              refs.current[index] = node;
            }}
            className="rds-otp__box"
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={digitLabel(index + 1, length)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            value={code.charAt(index)}
            disabled={disabled}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onFocus={(event) => event.currentTarget.select()}
          />
        ))}
      </div>
      {status}
    </div>
  );
}
