import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent } from 'react';
import { WarningFilled } from '@carbon/icons-react';
import { NUMBER_LOCALE, parseMoney } from '../format/format.js';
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

const MONEY_INVALID = 'Enter a whole amount, like 1,500,000';
const UNFINISHED = /^-?(?:[1-9]\d{0,2}(?:[.,]\d{3})*[.,]\d{0,2})?$/;

const SEPARATOR = /[.,\s]/;
const FOREIGN = /[.\s]/;
const BROUGHT = ['insertFromPaste', 'insertFromDrop'];
const LINES = /\s*[\r\n\t]+\s*/;
// Browsers turn a line break in typed or dictated text into a space, so there a space can stand between two amounts.
const GAPS = /\s+(?!₫$)/;

// The same digits with their commas and without a ₫, which the field shows itself; a zero in front stays, so that "1,000"
// without its 1 can become "2,000".
const grouped = (text: string): string => {
  const plain = text.split(',').join('').replace(/\s?₫$/, '');
  return /^-?\d+$/.test(plain) ? plain.replace(/\B(?=(\d{3})+$)/g, ',') : text;
};
// The place in a text after so many signs, commas not counted.
function placeAfter(text: string, count: number): number {
  let place = 0;
  for (let left = count; left > 0 && place < text.length; place += 1) if (text[place] !== ',') left -= 1;
  return place;
}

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
  /** Locale for separators. Default en-US. Not for vnd, which is read and written the same everywhere. */
  locale?: string;
  /** integer: whole numbers. decimal: decimals allowed. vnd: whole numbers with a ₫ suffix, shown as 1,234,567; dots and plain digits are read too. Default integer. */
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
  const L = { ...DEFAULT_LABELS, ...(format === 'vnd' ? { invalid: MONEY_INVALID } : null), ...labels };
  const id = useId();
  const money = format === 'vnd';
  const useLocale = money ? NUMBER_LOCALE : (locale ?? NUMBER_LOCALE);
  const decimals = format === 'decimal';
  const formatText = (next: number | null) => (next === null ? '' : formatLocaleNumber(next, useLocale, decimals));
  // Amounts get their commas back after every key, so that the text on the screen is always the amount that was read.
  // False while the text has a sign that somebody typed or pasted: then the whole text is read as it stands, or refused.
  const ownCommas = useRef(true);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<{ after: number; overComma: boolean } | null>(null);
  const brought = useRef<string | null>(null);
  // Set while a keyboard composes: whose commas they were before, and whether it has put in a sign of its own.
  const before = useRef<{ ownCommas: boolean; signs: boolean } | null>(null);
  const [composing, setComposing] = useState(false);
  const [edits, setEdits] = useState(0);
  const parse = (next: string): ParsedNumber =>
    money ? parseMoney(ownCommas.current ? next.split(',').join('') : next) : parseLocaleNumber(next, useLocale, decimals);
  const [text, setText] = useState(formatText(value));
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState<string | null>(null);

  const stopComposing = () => {
    before.current = null;
    setComposing(false);
  };

  // Keep the text in step with a value changed from outside, unless the text already means that value.
  useEffect(() => {
    const parsed = parse(text);
    if (!parsed.valid || parsed.value !== value) {
      stopComposing();
      ownCommas.current = true;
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

  const take = (raw: string) => {
    setText(raw);
    const parsed = parse(raw);
    if (!parsed.valid) {
      setInvalid(L.invalid);
      return;
    }
    const range = rangeError(parsed.value);
    setInvalid(range);
    onChange(parsed.value);
  };

  // The browser joins lines, so two amounts would become one: show them apart, which is refused.
  const refuseMany = (added: string, between: RegExp): boolean => {
    const amounts = added.trim();
    if (!between.test(amounts)) return false;
    brought.current = null;
    ownCommas.current = false;
    take(amounts.split(between).join(' / '));
    return true;
  };

  const startComposing = () => {
    if (!money) return;
    before.current = { ownCommas: ownCommas.current, signs: false };
    setComposing(true);
  };

  const endComposing = (field: HTMLInputElement, added: string) => {
    if (!before.current) return;
    const { signs } = before.current;
    ownCommas.current = before.current.ownCommas;
    stopComposing();
    if (!refuseMany(added, GAPS)) settle(field, signs ? field.value : added);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (!money) {
      take(raw);
      return;
    }
    const { inputType = '', data = null } = event.nativeEvent as InputEvent;
    // A keyboard that is still composing loses its place when the text changes under it, and then writes the digits twice.
    // Until it is done the text stays as it is and is read as it stands.
    if (before.current) {
      before.current.signs ||= SEPARATOR.test(data ?? raw);
      ownCommas.current = false;
      take(raw);
      return;
    }
    if (data !== null && !BROUGHT.includes(inputType) && refuseMany(data, GAPS)) return;
    // What this edit put in. Not known: all of it.
    const added = inputType.startsWith('delete') ? '' : BROUGHT.includes(inputType) ? (brought.current ?? raw) : (data ?? raw);
    brought.current = null;
    settle(event.target, added, inputType === 'deleteContentForward');
  };

  // After an edit: whose commas they are, then the text with its commas in their places.
  const settle = (field: HTMLInputElement, added: string, overComma = false) => {
    const raw = field.value;
    if (!SEPARATOR.test(raw)) ownCommas.current = true;
    else if (SEPARATOR.test(added)) ownCommas.current = false;
    // Typed commas in the right places are as good as its own.
    if (!FOREIGN.test(raw) && parseMoney(raw).valid) ownCommas.current = true;
    if (!ownCommas.current) {
      take(raw);
      return;
    }
    const place = field.selectionStart ?? raw.length;
    caret.current = { after: raw.slice(0, place).split(',').join('').length, overComma };
    setEdits((count) => count + 1);
    take(grouped(raw));
  };

  // The commas moved: the caret stays at its digit.
  useLayoutEffect(() => {
    const [field, wanted] = [input.current, caret.current];
    caret.current = null;
    if (!field || !wanted || document.activeElement !== field) return;
    const place = placeAfter(field.value, wanted.after);
    const at = wanted.overComma && field.value[place] === ',' ? place + 1 : place;
    field.setSelectionRange(at, at);
  }, [edits]);

  const bring = (event: ClipboardEvent | DragEvent, transfer: DataTransfer) => {
    if (!money) return;
    const lines = transfer.getData('text');
    if (refuseMany(lines, LINES)) event.preventDefault();
    else brought.current = lines.trim();
  };

  const handleBlur = () => {
    setFocused(false);
    if (before.current) stopComposing();
    const parsed = parse(text);
    if (!parsed.valid) return;
    ownCommas.current = true;
    setText(formatText(parsed.value));
  };

  // "1," and "1,23" are on the way to "1,234": say nothing before the field is left. onInvalid has it already.
  const unfinished = money && focused && (composing || UNFINISHED.test(text));
  const shownError = error ?? (unfinished ? undefined : (invalid ?? undefined));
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
          ref={input}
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
          onCompositionStart={startComposing}
          onCompositionEnd={(event) => endComposing(event.currentTarget, event.data)}
          onPaste={(event) => bring(event, event.clipboardData)}
          onDrop={(event) => bring(event, event.dataTransfer)}
          onFocus={() => setFocused(true)}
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
