import type { ReactNode } from 'react';
import { ContainedList } from '@carbon/react';

export interface ListProps {
  /** Name of the list. Always read by screen readers; shown above the rows with showLabel. */
  label: string;
  showLabel?: boolean;
  /** Small text beside the shown label, for example a count. */
  meta?: ReactNode;
  /** ListRow elements. */
  children: ReactNode;
  /** card: the rows sit on a white surface. plain (default): straight on the page. */
  surface?: 'plain' | 'card';
}

// The list around ListRow (Carbon ContainedList): its name, the row padding and the lines between the rows.
export function List({ label, showLabel = false, meta, children, surface = 'plain' }: ListProps) {
  return (
    <ContainedList
      label={label}
      action={showLabel && meta ? <span className="rds-list__meta">{meta}</span> : undefined}
      className={`rds-list rds-list--${surface}${showLabel ? '' : ' rds-list--quiet'}`}
    >
      {children}
    </ContainedList>
  );
}
