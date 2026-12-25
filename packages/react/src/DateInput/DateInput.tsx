import { useEffect, useId, useState, type ReactNode } from 'react';
import { Calendar, WarningFilled } from '@carbon/icons-react';
import { useInvalidSignal } from '../internal/useInvalidSignal.js';

export interface DateInputLabels {
  /** Shown when the text is not dd/mm/yyyy. */
  format?: string;
  /** Shown when the day does not exist (31/02). */
  invalid?: string;
  /** Shown when the date is outside min or max. */
  range?: string;
  /** Accessible name of the native date picker button. */
  picker?: string;
  /** Link that turns an automatic date into a manual one. */
  change?: string;
  /** Link that goes back to the automatic date. */
  useAuto?: string;
}

const DEFAULT_LABELS: Required<DateInputLabels> = {
  format: 'Use dd/mm/yyyy',
  invalid: 'This date does not exist',
  range: 'This date is outside the allowed range',
  picker: 'Pick a date',
  change: 'Change date',
  useAuto: 'Use automatic date',
};

export interface AutoDate {
  /** The derived date, yyyy-mm-dd. */
  value: string;
  /** Says how it was derived, for example "From the birth time". */
  note: string;
}

export interface DateInputProps {
  label: string;
  /** yyyy-mm-dd, or '' when empty. */
  value: string;
  /** Called with yyyy-mm-dd when the date is valid, or '' when it is cleared. */
  onChange: (iso: string) => void;
  /** Called with true when the field holds text that it cannot use (onChange does not get it), and with false when that is over. Keep Save off meanwhile. */
  onInvalid?: (invalid: boolean) => void;
  min?: string;
  max?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Extra toggles or notes under the field (for example a lunar-calendar switch). Rendered as given. */
  extras?: ReactNode;
  /** An automatic value. Shown read-only until the user picks "Change date". */
  auto?: AutoDate;
  labels?: DateInputLabels;
}

const DISPLAY = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

// yyyy-mm-dd to dd/mm/yyyy. Empty or unparseable input gives ''.
export function isoToDisplay(iso: string): string {
  const match = ISO.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

// Checks dd/mm/yyyy text and returns the yyyy-mm-dd value, or the reason it is not valid.
export function parseDisplayDate(
  text: string,
  min?: string,
  max?: string,
): { iso: string | null; error: 'empty' | 'format' | 'invalid' | 'range' | null } {
  const trimmed = text.trim();
  if (trimmed === '') return { iso: null, error: 'empty' };
  const match = DISPLAY.exec(trimmed);
  if (!match) return { iso: null, error: 'format' };
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
    return { iso: null, error: 'invalid' };
  }
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  if ((min && iso < min) || (max && iso > max)) return { iso: null, error: 'range' };
  return { iso, error: null };
}

// Date text field: dd/mm/yyyy entry checked on blur, a native date picker beside it, a slot for extra controls, and
// an automatic value that the user can override. The value passed to onChange is always yyyy-mm-dd.
export function DateInput({ label, value, onChange, onInvalid, min, max, helper, error, required = false, disabled = false, extras, auto, labels }: DateInputProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const [manual, setManual] = useState(!auto);
  const effective = auto && !manual ? auto.value : value;
  const [text, setText] = useState(isoToDisplay(effective));
  const [touched, setTouched] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Keep the text in step with the value from outside, unless the text already parses to that value.
  useEffect(() => {
    if (parseDisplayDate(text, min, max).iso !== effective) setText(isoToDisplay(effective));
  }, [effective]);

  // While typing too, before the message shows on blur. A value from outside is never the fault of the person.
  useInvalidSignal(text !== isoToDisplay(effective) && !['empty', null].includes(parseDisplayDate(text, min, max).error), onInvalid);

  const messageFor = (reason: ReturnType<typeof parseDisplayDate>['error']): string | null => {
    switch (reason) {
      case 'format':
        return L.format;
      case 'invalid':
        return L.invalid;
      case 'range':
        return L.range;
      default:
        return null;
    }
  };

  const handleChange = (raw: string) => {
    setText(raw);
    const parsed = parseDisplayDate(raw, min, max);
    if (parsed.iso !== null) {
      setLocalError(null);
      onChange(parsed.iso);
    } else if (parsed.error === 'empty') {
      setLocalError(null);
      onChange('');
    }
    if (touched) setLocalError(messageFor(parsed.error));
  };

  const handleBlur = () => {
    setTouched(true);
    setLocalError(messageFor(parseDisplayDate(text, min, max).error));
  };

  const shownError = error ?? localError ?? undefined;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const autoId = `${id}-auto`;
  const describedBy = [shownError ? errorId : null, helper && !shownError ? helperId : null, auto && !manual ? autoId : null]
    .filter(Boolean)
    .join(' ') || undefined;
  const readOnly = Boolean(auto && !manual);

  return (
    <div className={`rds-date${shownError ? ' rds-date--invalid' : ''}`}>
      <label className="rds-date__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="rds-field__required" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </label>
      <div className="rds-date__control">
        <input
          id={id}
          className="rds-date__input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/yyyy"
          value={text}
          readOnly={readOnly}
          required={required}
          disabled={disabled}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => handleChange(event.target.value)}
          onBlur={handleBlur}
        />
        <label className="rds-date__picker">
          <Calendar size={20} aria-hidden="true" />
          <input
            type="date"
            aria-label={L.picker}
            value={parseDisplayDate(text, min, max).iso ?? ''}
            min={min}
            max={max}
            disabled={disabled}
            onChange={(event) => {
              const iso = event.target.value;
              setText(isoToDisplay(iso));
              setTouched(true);
              setLocalError(null);
              onChange(iso);
            }}
          />
        </label>
      </div>
      {auto && !manual ? (
        <p id={autoId} className="rds-date__auto">
          <span>{auto.note}</span>
          <button type="button" className="rds-date__link" onClick={() => setManual(true)} disabled={disabled}>
            {L.change}
          </button>
        </p>
      ) : null}
      {auto && manual ? (
        <p className="rds-date__auto">
          <button
            type="button"
            className="rds-date__link"
            disabled={disabled}
            onClick={() => {
              setManual(false);
              setLocalError(null);
              onChange(auto.value);
            }}
          >
            {L.useAuto}
          </button>
        </p>
      ) : null}
      {helper && !shownError ? (
        <p id={helperId} className="rds-date__helper">
          {helper}
        </p>
      ) : null}
      {shownError ? (
        <p id={errorId} className="rds-date__error" role="alert">
          <WarningFilled size={16} aria-hidden="true" /> <span>{shownError}</span>
        </p>
      ) : null}
      {extras ? <div className="rds-date__slot">{extras}</div> : null}
    </div>
  );
}
