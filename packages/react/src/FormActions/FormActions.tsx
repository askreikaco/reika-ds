import type { ReactNode } from 'react';

export interface FormActionsProps {
  /** Accessible name of the bar. */
  label?: string;
  /** Left of the primary action from md; below it on phone. */
  secondary?: ReactNode;
  /** Right from md; on top, full width, on phone. */
  primary?: ReactNode;
}

// Sticky action bar at the bottom of a form. Primary sits on the right from md; on phone both buttons stack full width.
export function FormActions({ label = 'Form actions', secondary, primary }: FormActionsProps) {
  return (
    <div className="rds-form-actions" role="group" aria-label={label}>
      {secondary}
      {primary}
    </div>
  );
}
