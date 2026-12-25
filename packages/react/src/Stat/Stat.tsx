import { Children, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Subtract } from '@carbon/icons-react';
import { Column, Grid, Tile } from '@carbon/react';

export type StatSize = 'sm' | 'md' | 'lg';
export type StatTone = 'neutral' | 'success' | 'error';
export type StatTrendDir = 'up' | 'down' | 'flat';

export interface StatTrend {
  dir: StatTrendDir;
  text: ReactNode;
}

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  /** Value size. The size is the emphasis: the value is never bold. */
  size?: StatSize;
  tone?: StatTone;
  trend?: StatTrend;
  /** Visual after the value (a Sparkline, for example). */
  sparkline?: ReactNode;
  /** Wraps the stat in a Carbon Tile. */
  tile?: boolean;
  /** Root element. Use 'td' inside a table. */
  as?: 'div' | 'td';
  /** kpi: the value is the largest type on the page (a headline figure); default is the normal stat. */
  variant?: 'default' | 'kpi';
}

const TREND_ICON = { up: ArrowUp, down: ArrowDown, flat: Subtract } as const;
const TREND_ICON_SIZE = 16;

export function Stat({ label, value, sub, size = 'md', tone = 'neutral', trend, sparkline, tile = false, as = 'div', variant = 'default' }: StatProps) {
  const Root = as;
  const TrendIcon = trend ? TREND_ICON[trend.dir] : null;
  const body = (
    <>
      <span className="rds-stat__label">{label}</span>
      <span className="rds-stat__figure">
        <span className={`rds-stat__value rds-stat__value--${variant === 'kpi' ? 'kpi' : size} rds-stat__value--${tone}`}>{value}</span>
        {sparkline ? <span className="rds-stat__sparkline">{sparkline}</span> : null}
      </span>
      {sub ? <span className="rds-stat__sub">{sub}</span> : null}
      {trend ? (
        <span className={`rds-stat__trend rds-stat__trend--${trend.dir}`}>
          {TrendIcon ? <TrendIcon size={TREND_ICON_SIZE} aria-hidden="true" /> : null}
          <span>{trend.text}</span>
        </span>
      ) : null}
    </>
  );

  const rootClass = `rds-stat${variant === 'kpi' ? ' rds-stat--kpi' : ''}`;
  if (tile) {
    return <Tile className={`${rootClass} rds-stat--tile`}>{body}</Tile>;
  }
  return <Root className={rootClass}>{body}</Root>;
}

export interface MoneyStatProps {
  label: ReactNode;
  /** Amount in dong (VND). Formatted vi-VN with the ₫ sign; no decimals. */
  amount: number;
  /** Helper line under the amount: where the figure comes from. */
  source?: ReactNode;
  /** Pre-formatted time of the figure, for example "2026-12-01 09:00 (UTC+7)". Shown as "as of <time>". */
  asOf?: string;
  tone?: StatTone;
  size?: StatSize;
}

const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

/** Money figure: label above the amount, a source line, and an "as of" caption. Never summed with other figures. */
export function MoneyStat({ label, amount, source, asOf, tone = 'neutral', size = 'md' }: MoneyStatProps) {
  return (
    <div className="rds-stat rds-stat--money">
      <span className="rds-stat__label">{label}</span>
      <span className="rds-stat__figure">
        <span className={`rds-stat__value rds-stat__value--${size} rds-stat__value--${tone} rk-tabular`}>{VND.format(amount)}</span>
      </span>
      {source ? <span className="rds-stat__sub">{source}</span> : null}
      {asOf ? (
        <span className="rds-stat__asof">
          as of <time>{asOf}</time>
        </span>
      ) : null}
    </div>
  );
}

export interface StatGroupProps {
  /** Accessible name of the group, for example "Q4 figures". */
  label: string;
  /** Up to three Stat or MoneyStat children. A fourth is not rendered. */
  children: ReactNode;
  /** Figures per row on phone: 1 (default) or 2. */
  phoneColumns?: 1 | 2;
  /** Note under the group. Default: the figures are not added together. */
  note?: ReactNode;
}

/** Three figures side by side that are never summed. The group shows no total. */
export function StatGroup({ label, children, phoneColumns = 1, note = 'Figures are not added together.' }: StatGroupProps) {
  const items = Children.toArray(children).slice(0, 3);
  return (
    <div className="rds-stat-group" role="group" aria-label={label}>
      <div className={`rds-stat-group__items${phoneColumns === 2 ? ' rds-stat-group__items--two' : ''}`}>
        {items.map((child, index) => (
          <div key={index} className="rds-stat-group__item">
            {child}
          </div>
        ))}
      </div>
      {note ? <p className="rds-stat-group__note">{note}</p> : null}
    </div>
  );
}

export interface StatGridProps {
  cols?: 2 | 3 | 4;
  /** Figures per row on phone: 1 (default) or 2, for short values such as "161M ₫" or "12 days". */
  phoneColumns?: 1 | 2;
  children: ReactNode;
}

// Carbon 16-column grid for large screens (lg), 8 columns from md (two per row), 4 on phones (one or two per row).
const LG_SPAN = { 2: 8, 3: 5, 4: 4 } as const;
const MD_SPAN = 4;
const SM_SPAN = { 1: 4, 2: 2 } as const;

export function StatGrid({ cols = 3, phoneColumns = 1, children }: StatGridProps) {
  return (
    <Grid className="rds-stat-grid">
      {Children.toArray(children).map((child, index) => (
        <Column key={index} sm={SM_SPAN[phoneColumns]} md={MD_SPAN} lg={LG_SPAN[cols]}>
          {child}
        </Column>
      ))}
    </Grid>
  );
}
