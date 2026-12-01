import { Children, type ReactNode } from 'react';
import type { CSSProperties } from 'react';

export interface CardGridProps {
  /** Columns from lg up (at most 2 from md). 1 below md. */
  cols?: 1 | 2 | 3 | 4;
  /** Accessible name of the grid, for example "Projects". */
  label?: string;
  children: ReactNode;
}

// Cards in a responsive grid: one column below md, two from md, then cols from lg. Each child is one card (Card, Stat).
export function CardGrid({ cols = 3, label, children }: CardGridProps) {
  return (
    <ul className="rds-card-grid" style={{ '--rds-cols': cols, '--rds-md-cols': Math.min(cols, 2) } as CSSProperties} aria-label={label}>
      {Children.toArray(children).map((child, index) => (
        <li key={index} className="rds-card-grid__cell">
          {child}
        </li>
      ))}
    </ul>
  );
}
