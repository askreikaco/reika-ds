import type { ReactNode } from 'react';

export interface HelperTextProps {
  children: ReactNode;
  /** Adds an id so a field can point at it with aria-describedby. */
  id?: string;
  className?: string;
}

// Carbon helper-text-01 type (rds-helper-text): the hint line under a field or a heading.
export function HelperText({ children, id, className }: HelperTextProps) {
  const cls = className ? `rds-helper-text ${className}` : 'rds-helper-text';
  return (
    <p className={cls} id={id}>
      {children}
    </p>
  );
}
