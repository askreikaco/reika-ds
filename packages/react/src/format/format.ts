// One way to write amounts, dates and people in every app. Money in VND is a whole number; days and times are Vietnam time.
// Numbers have commas for thousands and a dot for decimals, in every language.
export const NUMBER_LOCALE = 'en-US';
const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const MILLION = 1_000_000;
const NBSP = '\u00a0';
const BILLION = 1_000_000_000;
const EXACT_BELOW = 10_000;
const VND = 'VND';

const digits = [0, 1, 2].map((maximumFractionDigits) => new Intl.NumberFormat(NUMBER_LOCALE, { maximumFractionDigits }));
const stampParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// Never minus zero.
const sign = (value: number, size: string): string => (value < 0 && size !== '0' ? '-' : '');
const exactSize = (value: number, currency: string): string => digits[currency === VND ? 0 : 2].format(Math.abs(value));

/** 10500000 -> "10,500,000 ₫"; another currency keeps its code and its cents: "1,240.5 USD". Never breaks over two lines. */
export function formatMoney(value: number, currency: string = VND): string {
  const size = exactSize(value, currency);
  return `${sign(value, size)}${size}${NBSP}${currency === VND ? '₫' : currency}`;
}

// Halves away from zero, on whole steps: 1,250,000 is 1.3M and -1,250,000 is -1.3M.
const inUnit = (size: number, unit: number, places: number): number => Math.round(size / (unit / 10 ** places)) / 10 ** places;

function shortSize(value: number, currency: string): string {
  const size = Math.abs(value);
  if (size < EXACT_BELOW) return exactSize(value, currency);
  if (size < MILLION) return `${digits[2].format(inUnit(size, MILLION, 2))}M`;
  // 999,960,000 would be 1,000M: it is 1B.
  const millions = inUnit(size, MILLION, 1);
  return millions < BILLION / MILLION ? `${digits[1].format(millions)}M` : `${digits[1].format(inUnit(size, BILLION, 1))}B`;
}

/** Only M and B: "44.5B", "872.8M", "0.95M". Below 10,000 the number itself: "5,000". No ₫; another currency keeps its code. */
export function formatMoneyShort(value: number, currency: string = VND): string {
  const size = shortSize(value, currency);
  return `${sign(value, size)}${size}${currency === VND ? '' : `${NBSP}${currency}`}`;
}

// Thousands all have the same sign between them: a comma, a dot or a space.
const WHOLE = /^-?(?:\d+|[1-9]\d{0,2}(?:([., \u00a0\u202f])\d{3}(?:\1\d{3})*))$/;

/** Reads a typed or pasted VND amount: "872,812,345", "872.812.345" and "872812345" are the same. Text that is unclear, such as "1.5", is refused, never guessed. */
export function parseMoney(text: string): { value: number | null; valid: boolean } {
  const plain = text.trim().replace(/\s?₫$/, '');
  if (plain === '') return { value: null, valid: text.trim() === '' };
  const value = Number(plain.replace(/[.,\s]/g, '')) + 0;
  return WHOLE.test(plain) && Number.isSafeInteger(value) ? { value, valid: true } : { value: null, valid: false };
}

/** A day or moment as the API sends it. Empty and broken values show as a dash. */
export type DateValue = string | Date | null | undefined;
const NONE = '—';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function stamp(value: DateValue): Record<string, string> | null {
  const date = new Date(value || Number.NaN);
  if (Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(stampParts.formatToParts(date).map((part) => [part.type, part.value]));
}

const DAY_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

// A calendar day (2026-12-25) stays that day in every time zone; a moment becomes its day in Vietnam.
function dayOf(value: DateValue): Record<string, string> | null {
  const parts = stamp(value);
  const only = typeof value === 'string' ? DAY_ONLY.exec(value) : null;
  return parts && only ? { year: only[1], month: only[2], day: only[3] } : parts;
}

const dayMonth = (parts: Record<string, string>) => `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]}`;

/** "2026-12-25" -> "25 Dec 2026". */
export function formatDay(value: DateValue): string {
  const parts = dayOf(value);
  return parts ? `${dayMonth(parts)} ${parts.year}` : NONE;
}

/** For list rows: "Fri 25 Dec" this year, "25 Dec 2025" in any other year. */
export function formatDayShort(value: DateValue, now: Date = new Date()): string {
  const parts = dayOf(value);
  if (!parts || parts.year !== stamp(now)?.year) return formatDay(value);
  const weekday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))).getUTCDay();
  return `${WEEKDAYS[weekday]} ${dayMonth(parts)}`;
}

/** "2026-12-25T02:05:00Z" -> "25 Dec 2026 09:05", Vietnam time. */
export function formatDayTime(value: DateValue): string {
  const parts = stamp(value);
  return parts ? `${dayMonth(parts)} ${parts.year} ${parts.hour}:${parts.minute}` : NONE;
}

/** A person without a stored name: "lan.tran@example.com" -> "Lan Tran". A plain name stays as it is. */
export function personName(person: string): string {
  if (!person.includes('@')) return person;
  return person
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
