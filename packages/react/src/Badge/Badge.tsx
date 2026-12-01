import type { ReactNode } from 'react';

export interface BadgeProps {
  count: number;
  /** Shown as max+ above this value. Default 99. */
  max?: number;
  /** Accessible text, for example "3 new messages". Default: the count alone. */
  label?: string;
  tone?: 'default' | 'danger';
  /** Hides the badge for zero (default true). */
  hideWhenZero?: boolean;
  /** Wraps an icon button or icon: the badge sits on its top-right corner. Without children, the badge is inline. */
  children?: ReactNode;
}

// Count bubble. Inline, or pinned to the corner of its child (an icon button) through rds-badge-anchor.
export function Badge({ count, max = 99, label, tone = 'default', hideWhenZero = true, children }: BadgeProps) {
  if (hideWhenZero && count <= 0) return <>{children ?? null}</>;
  const shown = count > max ? `${max}+` : String(count);
  const bubble = (
    <span className={`rds-badge rds-badge--${tone}`} role="status" aria-label={label ?? shown}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
  if (!children) return bubble;
  return (
    <span className="rds-badge-anchor">
      {children}
      {bubble}
    </span>
  );
}
