export interface SkeletonProps {
  /** lines: text lines (default 3). block: one box (a chart, a thumbnail, a card). */
  variant?: 'lines' | 'block';
  lines?: number;
  /** block only: height from the token scale. */
  height?: 'sm' | 'md' | 'lg';
}

// Placeholder while content loads. aria-hidden: the loading state is announced by the parent (StateBlock or InlineLoading).
export function Skeleton({ variant = 'lines', lines = 3, height = 'md' }: SkeletonProps) {
  if (variant === 'block') {
    return <div className={`rds-skeleton rds-skeleton--block rds-skeleton--${height}`} aria-hidden="true" />;
  }
  return (
    <div className="rds-skeleton rds-skeleton--lines" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className={`rds-skeleton__line${index === lines - 1 ? ' rds-skeleton__line--short' : ''}`} />
      ))}
    </div>
  );
}
