import type { ElementType, ReactNode } from 'react';
import { Button, InlineLoading, InlineNotification, SkeletonText, Tile } from '@carbon/react';
import { CheckmarkFilled, Time } from '@carbon/icons-react';

export type StateKind = 'empty' | 'loading' | 'error' | 'locked' | 'notFound' | 'success' | 'expired' | 'redirecting';

export interface StateBlockLabels {
  /** Error only: Retry button text. */
  retry?: string;
  /** Error only: notice title when no title prop is given. */
  errorTitle?: string;
}

const DEFAULT_LABELS: Required<StateBlockLabels> = { retry: 'Retry', errorTitle: 'Something went wrong' };

export interface StateBlockProps {
  kind: StateKind;
  title?: string;
  /** Loading and redirecting: text beside the spinner. Other kinds: paragraph under the title. */
  message?: ReactNode;
  /** Carbon icon for the tile kinds (empty, locked, notFound, success, expired). Error uses the notice icon. */
  icon?: ElementType;
  action?: ReactNode;
  /** Error only: adds a Retry button. */
  onRetry?: () => void;
  /** Built-in strings, English by default. */
  labels?: StateBlockLabels;
}

const ICON_SIZE = 32;

// One block for every empty, loading, error, locked, not-found, success, expired and redirecting state.
// loading and redirecting: role status, aria-busy; error and expired: role alert (error is an inline notice, Retry
// when onRetry is set); success: a tile with a check. empty, locked, notFound: tile with optional icon, title, message
// and action.
export function StateBlock({ kind, title, message, icon: Icon, action, onRetry, labels }: StateBlockProps) {
  const labelSet = { ...DEFAULT_LABELS, ...labels };
  if (kind === 'loading') {
    return (
      <div className="rds-state-block rds-state-block--loading" data-kind={kind} role="status" aria-busy="true">
        {title ? <p className="rds-state-block__title">{title}</p> : null}
        {message ? <InlineLoading status="active" description={message} /> : null}
        <SkeletonText paragraph lineCount={3} />
      </div>
    );
  }

  if (kind === 'redirecting') {
    return (
      <div className="rds-state-block rds-state-block--redirecting" data-kind={kind} role="status" aria-busy="true">
        <InlineLoading status="active" description={title ?? message} />
        {title && message ? <p className="rds-state-block__message">{message}</p> : null}
        {action ? <div className="rds-state-block__actions">{action}</div> : null}
      </div>
    );
  }

  if (kind === 'error') {
    return (
      <div className="rds-state-block rds-state-block--error" data-kind={kind}>
        <InlineNotification
          kind="error"
          role="alert"
          title={title ?? labelSet.errorTitle}
          hideCloseButton
          lowContrast
        />
        {message ? <p className="rds-state-block__message">{message}</p> : null}
        {onRetry || action ? (
          <div className="rds-state-block__actions">
            {onRetry ? (
              <Button kind="tertiary" size="sm" onClick={onRetry}>
                {labelSet.retry}
              </Button>
            ) : null}
            {action}
          </div>
        ) : null}
      </div>
    );
  }

  if (kind === 'expired') {
    return (
      <Tile className="rds-state-block rds-state-block--expired" data-kind={kind} role="alert">
        <Time size={ICON_SIZE} className="rds-state-block__icon" aria-hidden="true" />
        {title ? <p className="rds-state-block__title">{title}</p> : null}
        {message ? <p className="rds-state-block__message">{message}</p> : null}
        {action ? <div className="rds-state-block__actions">{action}</div> : null}
      </Tile>
    );
  }

  if (kind === 'success') {
    return (
      <Tile className="rds-state-block rds-state-block--success" data-kind={kind} role="status">
        <CheckmarkFilled size={ICON_SIZE} className="rds-state-block__icon" aria-hidden="true" />
        {title ? <p className="rds-state-block__title">{title}</p> : null}
        {message ? <p className="rds-state-block__message">{message}</p> : null}
        {action ? <div className="rds-state-block__actions">{action}</div> : null}
      </Tile>
    );
  }

  return (
    <Tile className={`rds-state-block rds-state-block--${kind}`} data-kind={kind}>
      {Icon ? <Icon size={ICON_SIZE} className="rds-state-block__icon" aria-hidden="true" /> : null}
      {title ? <p className="rds-state-block__title">{title}</p> : null}
      {message ? <p className="rds-state-block__message">{message}</p> : null}
      {action ? <div className="rds-state-block__actions">{action}</div> : null}
    </Tile>
  );
}
