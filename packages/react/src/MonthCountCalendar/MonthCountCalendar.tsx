import { useState } from 'react';
import { Button } from '@carbon/react';
import { ChevronLeft, ChevronRight } from '@carbon/icons-react';

/** Counts of one day, per series (a and b). Missing keys count as zero. */
export interface DayCount {
  a?: number;
  b?: number;
  /** The day belongs to series b, and there is nothing to count: a holiday. Its frame is drawn without a number. A count in `b` goes first. */
  mark?: boolean;
}

export interface MonthCountCalendarLabels {
  prev?: string;
  next?: string;
  /** Seven short weekday names, Monday first. */
  weekdays?: string[];
  /** Names of series a and b, used in the day label and the legend. */
  seriesA?: string;
  seriesB?: string;
}

export interface MonthCountCalendarProps {
  /** Counts keyed by local date, YYYY-MM-DD. */
  counts?: Record<string, DayCount>;
  /** Shown month, controlled. Without it the calendar keeps its own month, starting at today. */
  year?: number;
  /** 1 to 12, controlled together with year. */
  month?: number;
  onMonthChange?: (year: number, month: number) => void;
  /** Selected day, YYYY-MM-DD, controlled. Without it the selection starts at today. */
  selected?: string;
  onSelect?: (iso: string) => void;
  /** Locale for the month title. Default en. */
  locale?: string;
  /** Accessible name of the grid. */
  label: string;
  labels?: MonthCountCalendarLabels;
}

const DEFAULT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Local date as YYYY-MM-DD (no time zone shift). */
export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function todayIso(now: Date = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Day cells of a month, Monday first: null pads the first week, then 1..days. */
export function monthCells(year: number, month: number): Array<number | null> {
  const first = new Date(year, month - 1, 1).getDay(); // 0 = Sunday
  const offset = (first + 6) % 7; // Monday = 0
  const days = new Date(year, month, 0).getDate();
  const cells: Array<number | null> = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= days; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

// Month grid with a count badge per day for up to two series. Today is the default month and selection; prev and next move one month.
export function MonthCountCalendar({ counts = {}, year, month, onMonthChange, selected, onSelect, locale = 'en', label, labels }: MonthCountCalendarProps) {
  const today = new Date();
  const [innerYear, setInnerYear] = useState(today.getFullYear());
  const [innerMonth, setInnerMonth] = useState(today.getMonth() + 1);
  const [innerSelected, setInnerSelected] = useState(todayIso(today));
  const shownYear = year ?? innerYear;
  const shownMonth = month ?? innerMonth;
  const selectedDay = selected ?? innerSelected;
  const L = { prev: 'Previous month', next: 'Next month', weekdays: DEFAULT_WEEKDAYS, seriesA: 'Series A', seriesB: 'Series B', ...labels };
  const todayKey = todayIso(today);

  const move = (delta: number) => {
    const index = shownYear * 12 + (shownMonth - 1) + delta;
    const nextYear = Math.floor(index / 12);
    const nextMonth = (index % 12) + 1;
    if (year === undefined) {
      setInnerYear(nextYear);
      setInnerMonth(nextMonth);
    }
    onMonthChange?.(nextYear, nextMonth);
  };

  const pick = (iso: string) => {
    if (selected === undefined) setInnerSelected(iso);
    onSelect?.(iso);
  };

  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(shownYear, shownMonth - 1, 1));
  const cells = monthCells(shownYear, shownMonth);

  return (
    <div className="rds-mcal">
      <div className="rds-mcal__head">
        <Button kind="ghost" size="md" hasIconOnly renderIcon={ChevronLeft} iconDescription={L.prev} tooltipPosition="bottom" onClick={() => move(-1)} />
        <span className="rds-mcal__title" aria-live="polite">{title}</span>
        <Button kind="ghost" size="md" hasIconOnly renderIcon={ChevronRight} iconDescription={L.next} tooltipPosition="bottom" onClick={() => move(1)} />
      </div>
      <div className="rds-mcal__grid" role="grid" aria-label={label}>
        <div className="rds-mcal__row rds-mcal__row--head" role="row">
          {L.weekdays.map((name) => (
            <span key={name} role="columnheader" className="rds-mcal__weekday">{name}</span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <div key={r} className="rds-mcal__row" role="row">
            {cells.slice(r * 7, r * 7 + 7).map((day, c) => {
              if (day === null) return <span key={c} className="rds-mcal__pad" role="gridcell" aria-hidden="true" />;
              const iso = isoDate(shownYear, shownMonth, day);
              const count = counts[iso] ?? {};
              const parts = [
                count.a ? `${count.a} ${L.seriesA}` : null,
                count.b ? `${count.b} ${L.seriesB}` : count.mark ? L.seriesB : null,
              ].filter(Boolean);
              const classes = ['rds-mcal__day', iso === todayKey ? 'rds-mcal__day--today' : '', iso === selectedDay ? 'rds-mcal__day--selected' : '']
                .filter(Boolean)
                .join(' ');
              return (
                <span key={c} role="gridcell" aria-selected={iso === selectedDay} className="rds-mcal__cell">
                  <button
                    type="button"
                    className={classes}
                    aria-pressed={iso === selectedDay}
                    aria-label={[iso, ...parts].join(', ')}
                    onClick={() => pick(iso)}
                  >
                    <span className="rds-mcal__num" aria-hidden="true">{day}</span>
                    {count.a ? <span className="rds-mcal__badge rds-mcal__badge--a" aria-hidden="true">{count.a}</span> : null}
                    {count.b ? <span className="rds-mcal__badge rds-mcal__badge--b" aria-hidden="true">{count.b}</span> : null}
                    {count.mark && !count.b ? <span className="rds-mcal__badge rds-mcal__badge--b rds-mcal__badge--mark" aria-hidden="true" /> : null}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <ul className="rds-mcal__legend" aria-hidden="true">
        <li><span className="rds-mcal__swatch rds-mcal__swatch--a" />{L.seriesA}</li>
        <li><span className="rds-mcal__swatch rds-mcal__swatch--b" />{L.seriesB}</li>
      </ul>
    </div>
  );
}
