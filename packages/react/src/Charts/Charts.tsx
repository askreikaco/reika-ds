import type { ReactNode } from 'react';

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

// Sparkline: a line in a small box with no axes. Inline in a Stat or a table cell.
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const w = 100;
  const h = 24;
  const pts = toPoints(values, w, h);
  return (
    <svg className="rds-spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none">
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

export interface BarChartProps {
  data: ChartDatum[];
  /** Accessible name of the chart. */
  label: string;
  labels?: ChartLabels;
}

// Vertical bars from zero. Bar heights are shares of the largest value (a viewBox, so it scales with the card).
export function BarChart({ data, label, labels }: BarChartProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100;
  const h = 60;
  const band = data.length ? w / data.length : w;
  return (
    <figure className="rds-chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} preserveAspectRatio="none" className="rds-chart__svg">
        {data.map((d, i) => {
          const bh = (Math.max(0, d.value) / max) * (h - 2);
          return <rect key={d.label} className="rds-chart__fill1" x={i * band + band * 0.2} y={h - bh} width={band * 0.6} height={bh} />;
        })}
      </svg>
      <ul className="rds-chart__axis" aria-hidden="true">
        {data.map((d) => (
          <li key={d.label}>{d.label}</li>
        ))}
      </ul>
      <FallbackTable head={[L.category, L.value]} rows={data.map((d) => [d.label, d.value.toLocaleString('vi-VN')])} labels={L} />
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
        rows={xLabels.map((x, j) => [x, ...series.map((s) => (s.values[j] ?? 0).toLocaleString('vi-VN'))])}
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
      <Legend items={data.map((d) => `${d.label}: ${d.value.toLocaleString('vi-VN')}`)} />
      <FallbackTable head={[L.category, L.value]} rows={data.map((d) => [d.label, d.value.toLocaleString('vi-VN')])} labels={L} />
    </figure>
  );
}

export { toPoints as chartPoints };
