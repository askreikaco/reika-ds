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

function stamp(value: string | Date): Record<string, string> {
  return Object.fromEntries(stampParts.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
}

const DAY_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

// A calendar day (2026-12-25) stays that day in every time zone; a moment becomes its day in Vietnam.
function dayOf(value: string | Date): { day: string; month: string; year: string } {
  const only = typeof value === 'string' ? DAY_ONLY.exec(value) : null;
  if (only) return { year: only[1], month: only[2], day: only[3] };
  const { day, month, year } = stamp(value);
  return { day, month, year };
}

/** "2026-12-25" -> "25/12/2026". */
export function formatDay(value: string | Date): string {
  const { day, month, year } = dayOf(value);
  return `${day}/${month}/${year}`;
}

/** For list rows: "25/12" this year, "25/12/2025" in any other year. */
export function formatDayShort(value: string | Date, now: Date = new Date()): string {
  const { day, month, year } = dayOf(value);
  return year === stamp(now).year ? `${day}/${month}` : `${day}/${month}/${year}`;
}

/** "2026-12-25T02:05:00Z" -> "25/12/2026 09:05", Vietnam time. */
export function formatDayTime(value: string | Date): string {
  const { day, month, year, hour, minute } = stamp(value);
  return `${day}/${month}/${year} ${hour}:${minute}`;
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
