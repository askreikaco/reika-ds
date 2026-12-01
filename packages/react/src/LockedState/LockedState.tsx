import type { ReactNode } from 'react';
import { Locked } from '@carbon/icons-react';

export interface LockedStateProps {
  /** What the user cannot do, for example "Needs the finance role". */
  title: string;
  /** The role or permission needed, for example "Role: Finance". */
  role?: string;
  message?: ReactNode;
  /** Optional: a link to request access. */
  action?: ReactNode;
}

// The user may not use this part of the app. Says which role is needed; no error styling (it is not a fault).
export function LockedState({ title, role, message, action }: LockedStateProps) {
  return (
    <div className="rds-locked" role="note">
      <Locked size={32} className="rds-locked__icon" aria-hidden="true" />
      <p className="rds-locked__title">{title}</p>
      {role ? <p className="rds-locked__role">{role}</p> : null}
      {message ? <p className="rds-locked__message">{message}</p> : null}
      {action ? <div className="rds-locked__actions">{action}</div> : null}
    </div>
  );
}
