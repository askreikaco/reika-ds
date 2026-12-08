import type { ReactNode } from 'react';
import { Progress } from '../Progress/Progress.js';
import type { LinkComponent } from '../internal/link.js';
import { DefaultLink } from '../internal/link.js';

export interface CompletionNudgeStep {
  label: string;
  href: string;
}

export interface CompletionNudgeProps {
  /** Headline, for example "Complete your profile". */
  title: ReactNode;
  /** Completion, 0 to 100. */
  percent: number;
  /** Next steps: one link each, shown under the bar. */
  steps: CompletionNudgeStep[];
  /** Main action at the end, for example "Continue". */
  action?: { label: string; href: string };
  /** Router adapter for the links (same as ListRow linkAs). */
  linkAs?: LinkComponent;
  /** false (default): bar, steps and action. true: one line, "<title> <percent>% complete" and the action as an inline link; the steps are not shown. */
  compact?: boolean;
}

// Progress nudge: a bar with the percent, the next steps as links and one optional action. One primary action only.
export function CompletionNudge({ title, percent, steps, action, linkAs, compact = false }: CompletionNudgeProps) {
  const Link = linkAs ?? DefaultLink;
  const value = Math.min(100, Math.max(0, Math.round(Number.isFinite(percent) ? percent : 0)));
  if (compact) {
    return (
      <section className="rds-nudge rds-nudge--compact">
        <p className="rds-nudge__line">
          {title} <span className="rds-nudge__percent">{value}% complete</span>
        </p>
        {action ? (
          <Link href={action.href} className="rds-nudge__link">
            {action.label}
          </Link>
        ) : null}
      </section>
    );
  }
  return (
    <section className="rds-nudge">
      <Progress kind="bar" value={value} label={typeof title === 'string' ? title : undefined} helper={`${value}%`} />
      {steps.length > 0 ? (
        <ul className="rds-nudge__steps">
          {steps.map((step) => (
            <li key={step.href}>
              <Link href={step.href} className="rds-nudge__link">
                {step.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {action ? (
        <div className="rds-nudge__action">
          <Link href={action.href} className="rds-nudge__cta">
            {action.label}
          </Link>
        </div>
      ) : null}
    </section>
  );
}
