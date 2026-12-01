import type { ReactNode } from 'react';

export interface FieldGridProps {
  /** 2 or 3 columns from md up. One column on phone. */
  columns?: 2 | 3;
  children: ReactNode;
}

// Lays out fields side by side. Pass Field, DateInput, NumberInput or any control as children.
export function FieldGrid({ columns = 2, children }: FieldGridProps) {
  return <div className={`rds-field-grid rds-field-grid--${columns}`}>{children}</div>;
}
