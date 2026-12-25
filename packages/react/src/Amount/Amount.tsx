import type { ReactNode } from 'react';
import { formatMoney, formatMoneyShort } from '../format/format.js';

export interface AmountProps {
  /** Whole VND, or an amount in `currency`. null: not known, or not for this reader (see empty). */
  value: number | null;
  /** The code of another currency, for example USD. Default VND. */
  currency?: string;
  /** "10.5M" for lists and cards. The full amount stays as the tooltip and for screen readers. */
  short?: boolean;
  /** A plus before money that comes in, so the direction never depends on colour. */
  signed?: boolean;
  /** Shown for null: a dash, or for example "Ask the owner". */
  empty?: ReactNode;
}

// One amount: the same digits, one line, everywhere.
export function Amount({ value, currency, short = false, signed = false, empty = '—' }: AmountProps) {
  if (value === null) return <span className="rds-amount rds-amount--empty">{empty}</span>;
  const plus = signed && value > 0 ? '+' : '';
  const full = plus + formatMoney(value, currency);
  const text = short ? plus + formatMoneyShort(value, currency) : full;
  if (text === full) return <span className="rds-amount">{full}</span>;
  return (
    <span className="rds-amount" title={full}>
      <span aria-hidden="true">{text}</span>
      <span className="cds--visually-hidden">{full}</span>
    </span>
  );
}
