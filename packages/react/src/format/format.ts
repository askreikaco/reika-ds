// One way to write amounts, dates and people in every app. Money is a whole number of VND; days and times are Vietnam time.
const LOCALE = 'vi-VN';
const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const MILLION = 1_000_000;
const NBSP = '\u00a0';
const CURRENCY = `${NBSP}₫`;

const full = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const millions = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const stampParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 10500000 -> "10.500.000 ₫". Never breaks over two lines. */
export function formatMoney(value: number): string {
  return `${full.format(value)}${CURRENCY}`;
}

/** 10500000 -> "10,5M ₫". Below one million the full amount, so a small amount never reads as 0M. */
export function formatMoneyShort(value: number): string {
  return Math.abs(value) < MILLION ? formatMoney(value) : `${millions.format(value / MILLION)}M${CURRENCY}`;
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
