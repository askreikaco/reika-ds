import type { ReactNode } from 'react';
import { Avatar, type AvatarSize } from '../Avatar/Avatar.js';

export type CompletionBadgeTone = 'error' | 'info' | 'neutral' | 'success';

export interface CompletionRingProps {
  /** Full name: the avatar's accessible name. */
  name: string;
  src?: string;
  /** Profile completion, 0 to 100. Values outside the range are clamped. */
  percent: number;
  size?: AvatarSize;
  /** Small mark on the top-right corner of the ring (for example a count of open items). */
  badge?: ReactNode;
  /** Colour of the badge: error (default), info, neutral or success. */
  badgeTone?: CompletionBadgeTone;
  /** Accessible text for the completion, for example "Example 60% complete". Default: the name and the percent. */
  label?: string;
}

/** Percent clamped to 0..100 and rounded. */
export function completionPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

// Avatar inside a ring that shows the completion percent (the ring is an SVG circle with pathLength 100).
export function CompletionRing({ name, src, percent, size = 'lg', badge, badgeTone = 'error', label }: CompletionRingProps) {
  const pct = completionPercent(percent);
  return (
    <span className={`rds-completion rds-completion--${size}`} role="img" aria-label={label ?? `${name}, ${pct}%`}>
      <svg className="rds-completion__ring" viewBox="0 0 36 36" aria-hidden="true">
        <circle className="rds-completion__track" cx="18" cy="18" r="16" pathLength={100} />
        <circle className="rds-completion__value" cx="18" cy="18" r="16" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <span className="rds-completion__avatar">
        <Avatar name={name} src={src} size={size} />
      </span>
      {badge !== undefined && badge !== null ? <span className={`rds-completion__badge rds-completion__badge--${badgeTone}`}>{badge}</span> : null}
    </span>
  );
}
