import { useId, useState } from 'react';
import { View, ViewOff, WarningFilled } from '@carbon/icons-react';

export interface PasswordInputLabels {
  /** Accessible name of the toggle while the password is hidden (aria-pressed false). */
  show?: string;
}

const DEFAULT_LABELS: Required<PasswordInputLabels> = { show: 'Show password' };
const ICON_SIZE = 20;

export interface PasswordInputProps {
  /** Visible label. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: 'current-password' | 'new-password';
  labels?: PasswordInputLabels;
}

// Password text field with a show/hide toggle. The toggle is a 48px button with aria-pressed: pressed means shown.
export function PasswordInput({
  label,
  value,
  onChange,
  helper,
  error,
  required = false,
  disabled = false,
  autoComplete = 'current-password',
  labels,
}: PasswordInputProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const [shown, setShown] = useState(false);
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, helper && !error ? helperId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`rds-password${error ? ' rds-password--invalid' : ''}`}>
      <label className="rds-password__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="rds-field__required" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </label>
      <div className="rds-password__control">
        <input
          id={id}
          className="rds-password__input"
          type={shown ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="rds-password__toggle"
          aria-label={L.show}
          aria-pressed={shown}
          disabled={disabled}
          onClick={() => setShown((current) => !current)}
        >
          {shown ? <ViewOff size={ICON_SIZE} aria-hidden="true" /> : <View size={ICON_SIZE} aria-hidden="true" />}
        </button>
      </div>
      {helper && !error ? (
        <p id={helperId} className="rds-password__helper">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="rds-password__error" role="alert">
          <WarningFilled size={16} aria-hidden="true" /> <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
