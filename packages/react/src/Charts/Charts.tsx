import type { CSSProperties, ReactNode } from 'react';
import { NUMBER_LOCALE } from '../format/format.js';

// Plain SVG charts (no chart library). Colours: var(--rk-chart-1..5) through CSS classes, never raw colour in code.
// Every chart has an accessible table fallback (a details element with the same data), and a legend with swatches.

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ChartSeries {
  name: string;
  values: number[];
}

const MAX_SERIES = 5;

export interface ChartLabels {
  /** Summary of the data table fallback. */
  table?: string;
  /** Name column of the fallback table. */
  category?: string;
  /** Value column header of the fallback table. */
  value?: string;
}

const DEFAULT_LABELS: Required<ChartLabels> = { table: 'Data table', category: 'Category', value: 'Value' };

function FallbackTable({ head, rows, labels }: { head: string[]; rows: ReactNode[][]; labels: Required<ChartLabels> }) {
  return (
    <details className="rds-chart__table">
      <summary>{labels.table}</summary>
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((c, j) => (
                <td key={j} className={j > 0 ? "rds-chart__num" : undefined}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function Legend({ items }: { items: string[] }) {
  return (
    <ul className="rds-chart__legend">
      {items.map((name, i) => (
        <li key={name} className="rds-chart__legend-item">
          <span className={`rds-chart__swatch rds-chart__fill${(i % MAX_SERIES) + 1}`} aria-hidden="true" />
          {name}
        </li>
      ))}
    </ul>
  );
}

export interface SparklineProps {
  values: number[];
  /** Accessible name of the line. */
  label: string;
  /** false (default): 4rem wide, inline in a Stat or a table cell. true: spans the full width of its container (height unchanged). */
  fill?: boolean;
}

// Sparkline: a line in a small box with no axes. Inline in a Stat or a table cell, or full width with fill.
export function Sparkline({ values, label, fill = false }: SparklineProps) {
  const w = 100;
  const h = 24;
  const pts = toPoints(values, w, h);
  return (
    <svg className={`rds-spark${fill ? ' rds-spark--fill' : ''}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none">
      {pts ? <polyline className="rds-chart__stroke1 rds-spark__line" points={pts} fill="none" /> : null}
    </svg>
  );
}

function toPoints(values: number[], w: number, h: number): string {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? w / (values.length - 1) : 0;
  return values.map((v, i) => `${(i * step).toFixed(2)},${(h - ((v - min) / span) * h).toFixed(2)}`).join(' ');
}

export type BarOrientation = 'vertical' | 'horizontal';
export type BarSort = 'none' | 'desc' | 'asc';

export interface BarChartProps {
  data: ChartDatum[];
  /** Accessible name of the chart. */
  label: string;
  labels?: ChartLabels;
  /** vertical (default): columns from zero. horizontal: one row per category, labels on the left. */
  orientation?: BarOrientation;
  /** Order of the categories: none keeps the data order (default), desc largest first, asc smallest first. */
  sort?: BarSort;
  /** horizontal only: values may be negative; bars grow left or right of a centre line (diverging). */
  diverging?: boolean;
  /** vertical only: one dashed comparison line on the same scale, one value per datum (for example last year). */
  comparison?: ChartSeries;
  /** Legend name of the bars (vertical only, with comparison). Default: the value label. */
  barName?: string;
}

function sortData(data: ChartDatum[], sort: BarSort): ChartDatum[] {
  if (sort === 'none') return data;
  const sign = sort === 'desc' ? -1 : 1;
  return [...data].sort((a, b) => sign * (a.value - b.value));
}

// Horizontal bars (plain rows: label, track, bar). Diverging: the centre line is 50 %, the largest absolute value fills half the track.
function HorizontalBars({ data, label, diverging, labels }: { data: ChartDatum[]; label: string; diverging: boolean; labels: Required<ChartLabels> }) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  return (
    <figure className="rds-chart rds-chart--hbar">
      <ul className={`rds-hbar${diverging ? ' rds-hbar--diverging' : ''}`} aria-label={label}>
        {data.map((d) => {
          const size = (Math.abs(d.value) / max) * (diverging ? 50 : 100);
          const start = diverging ? (d.value < 0 ? 50 - size : 50) : 0;
          return (
            <li key={d.label} className="rds-hbar__row">
              <span className="rds-hbar__label">{d.label}</span>
              <span className="rds-hbar__track">
                <span
                  className={`rds-hbar__fill${d.value < 0 ? ' rds-hbar__fill--negative' : ''}`}
                  style={{ '--rds-bar-start': String(start), '--rds-bar-size': String(size) } as CSSProperties}
                />
              </span>
              <span className="rds-chart__num rds-hbar__value">{d.value.toLocaleString(NUMBER_LOCALE)}</span>
            </li>
          );
        })}
      </ul>
      <FallbackTable head={[labels.category, labels.value]} rows={data.map((d) => [d.label, d.value.toLocaleString(NUMBER_LOCALE)])} labels={labels} />
    </figure>
  );
}

// Bars: vertical columns from zero (optionally with one dashed comparison line on the same scale), or horizontal rows.
// Sort and diverging are options of the same chart. Bar heights are shares of the largest value (a viewBox, so it scales with the card).
export function BarChart({ data, label, labels, orientation = 'vertical', sort = 'none', diverging = false, comparison, barName }: BarChartProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const rows = sortData(data, sort);
  if (orientation === 'horizontal') {
    return <HorizontalBars data={rows} label={label} diverging={diverging} labels={L} />;
  }
  const values = [...rows.map((d) => d.value), ...(comparison?.values ?? [])];
  const max = Math.max(1, ...values);
  const w = 100;
  const h = 60;
  const band = rows.length ? w / rows.length : w;
  const compare = comparison
    ? rows.map((_, i) => `${(i * band + band / 2).toFixed(2)},${(h - ((Math.max(0, comparison.values[i] ?? 0)) / max) * (h - 2)).toFixed(2)}`).join(' ')
    : '';
  return (
    <figure className="rds-chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none" className="rds-chart__svg">
        {rows.map((d, i) => {
          const bh = (Math.max(0, d.value) / max) * (h - 2);
          return <rect key={d.label} className="rds-chart__fill1" x={i * band + band * 0.2} y={h - bh} width={band * 0.6} height={bh} />;
        })}
        {comparison ? <polyline className="rds-chart__stroke2 rds-chart__line rds-chart__dash" points={compare} /> : null}
      </svg>
      <ul className="rds-chart__axis rds-chart__axis--bars" aria-hidden="true">
        {rows.map((d) => (
          <li key={d.label}>{d.label}</li>
        ))}
      </ul>
      {comparison ? (
        <Legend items={[barName ?? L.value, comparison.name]} />
      ) : null}
      <FallbackTable
        head={comparison ? [L.category, L.value, comparison.name] : [L.category, L.value]}
        rows={rows.map((d, i) => (comparison ? [d.label, d.value.toLocaleString(NUMBER_LOCALE), (comparison.values[i] ?? 0).toLocaleString(NUMBER_LOCALE)] : [d.label, d.value.toLocaleString(NUMBER_LOCALE)]))}
        labels={L}
      />
    </figure>
  );
}

export interface StackedBarChartProps {
  /** One column per category, in order. */
  categories: string[];
  /** Up to five stacked parts; values[i] is the part's value in categories[i]. Values are positive. */
  series: ChartSeries[];
  label: string;
  labels?: ChartLabels;
}

// Stacked columns: each column is the sum of its parts, one colour per series (legend names them, the table holds every value).
export function StackedBarChart({ categories, series, label, labels }: StackedBarChartProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const w = 100;
  const h = 60;
  const band = categories.length ? w / categories.length : w;
  const totals = categories.map((_, i) => series.slice(0, MAX_SERIES).reduce((sum, s) => sum + Math.max(0, s.values[i] ?? 0), 0));
  const max = Math.max(1, ...totals);
  return (
    <figure className="rds-chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none" className="rds-chart__svg">
        {categories.map((cat, i) => {
          let base = h;
          return series.slice(0, MAX_SERIES).map((s, j) => {
            const bh = (Math.max(0, s.values[i] ?? 0) / max) * (h - 2);
            base -= bh;
            return <rect key={`${cat}-${s.name}`} className={`rds-chart__fill${j + 1}`} x={i * band + band * 0.2} y={base} width={band * 0.6} height={bh} />;
          });
        })}
      </svg>
      <ul className="rds-chart__axis rds-chart__axis--bars" aria-hidden="true">
        {categories.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <Legend items={series.map((s) => s.name)} />
      <FallbackTable
        head={[L.category, ...series.map((s) => s.name)]}
        rows={categories.map((c, i) => [c, ...series.map((s) => (s.values[i] ?? 0).toLocaleString(NUMBER_LOCALE))])}
        labels={L}
      />
    </figure>
  );
}

export interface LineChartProps {
  series: ChartSeries[];
  /** x-axis labels, one per value. */
  xLabels: string[];
  label: string;
  labels?: ChartLabels;
}

// Up to five lines on one scale. Legend names each line; the table holds every value.
export function LineChart({ series, xLabels, label, labels }: LineChartProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const w = 100;
  const h = 50;
  const all = series.flatMap((s) => s.values);
  const min = Math.min(0, ...all);
  const max = Math.max(1, ...all);
  const span = max - min || 1;
  const step = xLabels.length > 1 ? w / (xLabels.length - 1) : 0;
  return (
    <figure className="rds-chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none" className="rds-chart__svg">
        {series.slice(0, MAX_SERIES).map((s, i) => (
          <polyline
            key={s.name}
            className={`rds-chart__stroke${i + 1} rds-chart__line`}
            points={s.values.map((v, j) => `${(j * step).toFixed(2)},${(h - ((v - min) / span) * h).toFixed(2)}`).join(' ')}
          />
        ))}
      </svg>
      <ul className="rds-chart__axis" aria-hidden="true">
        {xLabels.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <Legend items={series.map((s) => s.name)} />
      <FallbackTable
        head={[L.category, ...series.map((s) => s.name)]}
        rows={xLabels.map((x, j) => [x, ...series.map((s) => (s.values[j] ?? 0).toLocaleString(NUMBER_LOCALE))])}
        labels={L}
      />
    </figure>
  );
}

export interface DonutChartProps {
  data: ChartDatum[];
  label: string;
  /** Text in the hole, for example the total. */
  center?: ReactNode;
  labels?: ChartLabels;
}

// Donut: slices are arc segments from stroke-dasharray on a circle (no path maths needed in the browser).
export function DonutChart({ data, label, center, labels }: DonutChartProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
  const r = 15.9155;
  let offset = 25;
  const slices = data.map((d, i) => {
    const frac = total > 0 ? (Math.max(0, d.value) / total) * 100 : 0;
    const el = (
      <circle
        key={d.label}
        className={`rds-chart__slice rds-chart__stroke${(i % MAX_SERIES) + 1}`}
        cx="21"
        cy="21"
        r={r}
        strokeWidth="6"
        strokeDasharray={`${frac} ${100 - frac}`}
        strokeDashoffset={offset}
      />
    );
    offset -= frac;
    return el;
  });
  return (
    <figure className="rds-chart rds-chart--donut">
      <div className="rds-chart__donut">
        <svg viewBox="0 0 42 42" role="img" aria-label={label} className="rds-chart__svg">{slices}</svg>
        {center !== undefined ? <div className="rds-chart__center">{center}</div> : null}
      </div>
      <Legend items={data.map((d) => `${d.label}: ${d.value.toLocaleString(NUMBER_LOCALE)}`)} />
      <FallbackTable head={[L.category, L.value]} rows={data.map((d) => [d.label, d.value.toLocaleString(NUMBER_LOCALE)])} labels={L} />
    </figure>
  );
}

export { toPoints as chartPoints };
