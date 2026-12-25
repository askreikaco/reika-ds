import { useEffect, useId, useRef, useState } from 'react';
import { WarningFilled } from '@carbon/icons-react';

export interface TimeInputLabels {
  /** Shown when the text is not a time. */
  format?: string;
  /** Shown when the time is outside min or max. */
  range?: string;
}

const DEFAULT_LABELS: Required<TimeInputLabels> = {
  format: 'Use 24 hours, for example 18:30',
  range: 'This time is outside the allowed range',
};

export interface TimeInputProps {
  label: string;
  /** HH:MM in 24 hours, or '' when empty. While the text is wrong the value is already '': a "Clear" button of the page
   *  then gives the field a new key to empty the text too. */
  value: string;
  /** Called with HH:MM when the time is valid, or '' when it is cleared. */
  onChange: (time: string) => void;
  /** Earliest time, HH:MM. */
  min?: string;
  /** Latest time, HH:MM. */
  max?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Form name; the field then posts its text. */
  name?: string;
  labels?: TimeInputLabels;
}

// "18:30", "18.30", "18h30", "18h" and the digits alone ("1830", "830", "18"), as people type them on a number keypad.
const PARTS = /^(\d{1,2})\s*[:.hH]\s*(\d{2})?$/;
const DIGITS = /^\d{1,4}$/;

/** Text to HH:MM in 24 hours, or the reason it is not valid. */
export function parseTime(text: string, min?: string, max?: string): { time: string | null; error: 'empty' | 'format' | 'range' | null } {
  const trimmed = text.trim();
  if (trimmed === '') return { time: null, error: 'empty' };
  let hours: number;
  let minutes: number;
  const parts = PARTS.exec(trimmed);
  if (parts) {
    // "18:" is unfinished; "18h" is a full hour.
    if (parts[2] === undefined && !/[hH]$/.test(trimmed)) return { time: null, error: 'format' };
    hours = Number(parts[1]);
    minutes = Number(parts[2] ?? 0);
  } else if (DIGITS.test(trimmed)) {
    const split = trimmed.length > 2 ? trimmed.length - 2 : trimmed.length;
    hours = Number(trimmed.slice(0, split));
    minutes = Number(trimmed.slice(split) || 0);
  } else {
    return { time: null, error: 'format' };
  }
  if (hours > 23 || minutes > 59) return { time: null, error: 'format' };
  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  if ((min && time < min) || (max && time > max)) return { time: null, error: 'range' };
  return { time, error: null };
}

const FULL = /^\d{2}:\d{2}$/;

// Time text field, 24 hours. Digits are enough ("1830"); the field writes 18:30 when the person leaves it. A native time
// field is not used: its 12 or 24 hours follow the phone's own setting.
export function TimeInput({ label, value, onChange, min, max, helper, error, required = false, disabled = false, name, labels }: TimeInputProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const [text, setText] = useState(value);
  const [localError, setLocalError] = useState<string | null>(null);

  // The value this field last reported: a change to that value is our own and must not rewrite what is being typed.
  const reported = useRef(value);

  useEffect(() => {
    if (value === reported.current) return;
    reported.current = value;
    setText(value);
    setLocalError(null);
  }, [value]);

  const report = (time: string) => {
    if (time === reported.current) return;
    reported.current = time;
    onChange(time);
  };

  const handleChange = (raw: string) => {
    setText(raw);
    setLocalError(null);
    // Only a finished time counts while typing: "18" may still become 18:30. Until then the field has no value, so a
    // form can never save the time that stood there before.
    const typed = raw.trim();
    report(FULL.test(typed) || /^\d{4}$/.test(typed) ? (parseTime(typed, min, max).time ?? '') : '');
  };

  // On leaving the field, and on Enter before the form is sent.
  const finish = () => {
    const parsed = parseTime(text, min, max);
    if (parsed.time) {
      setText(parsed.time);
      setLocalError(null);
      report(parsed.time);
    } else if (parsed.error !== 'empty') {
      setLocalError(parsed.error === 'range' ? L.range : L.format);
    }
  };

  const shownError = error ?? localError ?? undefined;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;

  return (
    <div className="rds-time">
      <label className="rds-time__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="rds-field__required" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </label>
      <input
        id={id}
        className="rds-time__input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="18:30"
        maxLength={5}
        name={name}
        value={text}
        required={required}
        disabled={disabled}
        aria-invalid={shownError ? true : undefined}
        aria-describedby={shownError ? errorId : helper ? helperId : undefined}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={finish}
        onKeyDown={(event) => {
          if (event.key === 'Enter') finish();
        }}
      />
      {shownError ? (
        <p id={errorId} className="rds-time__error" role="alert">
          <WarningFilled size={16} aria-hidden="true" /> <span>{shownError}</span>
        </p>
      ) : helper ? (
        <p id={helperId} className="rds-time__helper">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
