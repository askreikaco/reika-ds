import { useId, type ChangeEvent, type ClipboardEvent, type SyntheticEvent } from 'react';
import { WarningFilled } from '@carbon/icons-react';

export interface OtpInputLabels {
  /** @deprecated No longer used: the boxes are one field, named by `label`. */
  digit?: (position: number, total: number) => string;
}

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

// The one code in a text: "123456", "123 456", "Your code is 123-456". Null when there is none, or more than one.
function codeIn(text: string, length: number): string | null {
  const joined = text.replace(/(\d)[\s\u2010-\u2013-]+(?=\d)/g, '$1');
  for (const one of [text, joined]) {
    const found = new Set(one.split(/\D+/).filter((digits) => digits.length === length));
    if (found.size > 0) return found.size === 1 ? [...found][0] : null;
  }
  return null;
}

// Numeric one-time code. One real field lies over the drawn boxes, so a long press anywhere on them offers Paste, and the code the phone
// finds by itself or just copied (autocomplete="one-time-code") fills all of them. The caret stays behind the last digit.
export function OtpInput({ label, value, onChange, length = 6, variant = 'boxes', helper, error, disabled = false }: OtpInputProps) {
  const id = useId();
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, helper && !error ? helperId : null].filter(Boolean).join(' ') || undefined;
  const code = onlyDigits(value).slice(0, length);

  const setCode = (next: string) => {
    if (next !== code) onChange(next);
  };
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setCode(codeIn(raw, length) ?? onlyDigits(raw).slice(0, length));
  };
  // No maxLength on the field: the browser would cut "123 456" before anybody has read it.
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const text = event.clipboardData.getData('text');
    const digits = onlyDigits(text);
    if (digits) setCode(codeIn(text, length) ?? (digits.length < length ? code + digits : digits).slice(0, length));
  };
  const caretToEnd = (event: SyntheticEvent<HTMLInputElement>) => {
    const { selectionStart, selectionEnd, value: shown } = event.currentTarget;
    if (selectionStart === selectionEnd && selectionEnd !== shown.length) event.currentTarget.setSelectionRange(shown.length, shown.length);
  };

  const input = (
    <input
      id={id}
      className={variant === 'single' ? 'rds-otp__single' : 'rds-otp__field'}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      value={code}
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      onChange={handleChange}
      onPaste={handlePaste}
      onSelect={variant === 'single' ? undefined : caretToEnd}
    />
  );

  return (
    <div className={variant === 'single' ? 'rds-otp rds-otp--single' : 'rds-otp'}>
      <label className="rds-otp__label" htmlFor={id}>
        {label}
      </label>
      {variant === 'single' ? (
        input
      ) : (
        <div className="rds-otp__boxes" data-disabled={disabled || undefined} data-invalid={error ? true : undefined}>
          {input}
          {Array.from({ length }, (_, index) => (
            <span key={index} className="rds-otp__box" aria-hidden="true" data-next={index === Math.min(code.length, length - 1) || undefined}>
              {code.charAt(index)}
            </span>
          ))}
        </div>
      )}
      {error ? (
        <p id={errorId} className="rds-otp__error" role="alert">
          <WarningFilled size={16} aria-hidden="true" /> <span>{error}</span>
        </p>
      ) : helper ? (
        <p id={helperId} className="rds-otp__helper">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
