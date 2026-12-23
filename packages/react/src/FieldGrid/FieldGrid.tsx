import type { ReactNode } from 'react';

export interface FieldGridProps {
  /** 2 or 3 columns from md up. */
  columns?: 2 | 3;
  /** Columns on phone. Default 1; 2 suits short read-only values. */
  phoneColumns?: 1 | 2;
  children: ReactNode;
}

// Lays out fields side by side. Pass Field, DateInput, NumberInput or any control as children.
export function FieldGrid({ columns = 2, phoneColumns = 1, children }: FieldGridProps) {
  return <div className={`rds-field-grid rds-field-grid--${columns}${phoneColumns === 2 ? ' rds-field-grid--phone-2' : ''}`}>{children}</div>;
}
