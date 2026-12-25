import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { WarningFilled } from '@carbon/icons-react';
import { useInvalidSignal } from '../internal/useInvalidSignal.js';

export type NumberFormat = 'integer' | 'decimal' | 'vnd';

export interface NumberInputLabels {
  /** Shown when the text is not a number in the locale (or has decimals in an integer format). */
  invalid?: string;
  /** Shown when the value is outside min or max. Receives both bounds. */
  range?: (min: number | undefined, max: number | undefined) => string;
}

const DEFAULT_LABELS: Required<NumberInputLabels> = {
  invalid: 'Enter a number',
  range: (min, max) => `Enter a number${min !== undefined ? ` from ${min}` : ''}${max !== undefined ? ` to ${max}` : ''}`,
};

// Group and decimal characters of a locale, read from Intl so every locale works the same way.
export function localeSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234567.5);
  return {
    group: parts.find((part) => part.type === 'group')?.value ?? ',',
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
  };
}

// Display text for a number: the locale's group separators, no trailing decimals in an integer format.
export function formatLocaleNumber(value: number, locale: string, decimals: boolean): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: decimals ? 20 : 0 }).format(value);
}

export interface ParsedNumber {
  /** The number, or null when the text is empty. */
  value: number | null;
  /** False when the text is not a number in this locale. */
  valid: boolean;
}

// Parses text typed in a locale: "1.234.567" is 1234567 in vi-VN, "1,234,567" in en-US. Spaces are ignored.
// Integer formats (decimals = false) reject a decimal separator.
export function parseLocaleNumber(text: string, locale: string, decimals = true): ParsedNumber {
  const compact = text.replace(/[\s  ]/g, '');
  if (compact === '') return { value: null, valid: true };
  const { group, decimal } = localeSeparators(locale);
  let normal = compact;
  if (group.trim() !== '') normal = normal.split(group).join('');
  if (!decimals && normal.includes(decimal) && decimal !== group) return { value: null, valid: false };
  if (decimal !== '.') normal = normal.split(decimal).join('.');
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return { value: null, valid: false };
  const value = Number(normal);
  return Number.isFinite(value) ? { value, valid: true } : { value: null, valid: false };
}

export interface NumberInputProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  /** Called with true when the field holds text that is no number, or a number outside min and max, and with false when that is over. Keep Save off meanwhile. */
  onInvalid?: (invalid: boolean) => void;
  /** Locale for separators. Default vi-VN (VND amounts). */
  locale?: string;
  /** integer: whole numbers. decimal: decimals allowed. vnd: whole numbers in vi-VN with a ₫ suffix. Default integer. */
  format?: NumberFormat;
  min?: number;
  max?: number;
  helper?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  labels?: NumberInputLabels;
}

// Numeric text field. Right-aligned, tabular figures. Reports a number when the text parses; reformats on blur.
export function NumberInput({
  label,
  value,
  onChange,
  onInvalid,
  locale,
  format = 'integer',
  min,
  max,
  helper,
  error,
  required = false,
  disabled = false,
  labels,
}: NumberInputProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const useLocale = locale ?? (format === 'vnd' ? 'vi-VN' : 'en-US');
  const decimals = format === 'decimal';
  const formatText = (next: number | null) => (next === null ? '' : formatLocaleNumber(next, useLocale, decimals));
  const [text, setText] = useState(formatText(value));
  const [invalid, setInvalid] = useState<string | null>(null);

  // Keep the text in step with a value changed from outside, unless the text already means that value.
  useEffect(() => {
    const parsed = parseLocaleNumber(text, useLocale, decimals);
    if (!parsed.valid || parsed.value !== value) {
      setText(formatText(value));
      setInvalid(null);
    }
  }, [value, useLocale, decimals]);

  useInvalidSignal(invalid !== null, onInvalid);

  const rangeError = (next: number | null): string | null => {
    if (next === null) return null;
    if ((min !== undefined && next < min) || (max !== undefined && next > max)) return L.range(min, max);
    return null;
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setText(raw);
    const parsed = parseLocaleNumber(raw, useLocale, decimals);
    if (!parsed.valid) {
      setInvalid(L.invalid);
      return;
    }
    const range = rangeError(parsed.value);
    setInvalid(range);
    onChange(parsed.value);
  };

  const handleBlur = () => {
    const parsed = parseLocaleNumber(text, useLocale, decimals);
    if (parsed.valid) setText(formatText(parsed.value));
  };

  const shownError = error ?? invalid ?? undefined;
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy = [shownError ? errorId : null, helper && !shownError ? helperId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`rds-number${shownError ? ' rds-number--invalid' : ''}`}>
      <label className="rds-number__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="rds-field__required" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </label>
      <div className="rds-number__control">
        <input
          id={id}
          className="rds-number__input"
          type="text"
          inputMode={decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={text}
          required={required}
          disabled={disabled}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        {format === 'vnd' ? (
          <span className="rds-number__suffix" aria-hidden="true">
            ₫
          </span>
        ) : null}
      </div>
      {helper && !shownError ? (
        <p id={helperId} className="rds-number__helper">
          {helper}
        </p>
      ) : null}
      {shownError ? (
        <p id={errorId} className="rds-number__error" role="alert">
          <WarningFilled size={16} aria-hidden="true" /> <span>{shownError}</span>
        </p>
      ) : null}
    </div>
  );
}
