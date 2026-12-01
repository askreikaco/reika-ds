import type { ReactNode } from 'react';

export interface OutboxBannerProps {
  /** Changes waiting to be sent. Renders nothing at 0. */
  count: number;
  /** Text with {count} filled in. */
  text?: string;
  /** Retry or review button. */
  action?: ReactNode;
}

// Banner for the outbox: changes made offline that are not sent yet (role status).
export function OutboxBanner({ count, text = '{count} changes waiting to send', action }: OutboxBannerProps) {
  if (count <= 0) return null;
  return (
    <div className="rds-outbox" role="status">
      <p className="rds-outbox__text">{text.replace('{count}', String(count))}</p>
      {action ? <div className="rds-outbox__action">{action}</div> : null}
    </div>
  );
}
