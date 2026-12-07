import { Button } from '@carbon/react';

/**
 * @deprecated Use <ToastProvider> and useToast() (queue, action and timeout). Kept for existing apps in 1.0.
 */
export interface UpdateToastProps {
  /** Shows the toast only while true. The caller watches for a new version. */
  open: boolean;
  /** Toast text, for example "A new version is ready." */
  title: string;
  /** Primary action, for example "Reload". */
  actionLabel: string;
  onReload: () => void;
  onDismiss: () => void;
  /** Secondary action text. */
  dismissLabel?: string;
}

// Presentational toast offering a reload when a new app version is ready. Renders nothing while closed.
export function UpdateToast({ open, title, actionLabel, onReload, onDismiss, dismissLabel = 'Dismiss' }: UpdateToastProps) {
  if (!open) return null;
  return (
    <div role="status" className="rds-update-toast">
      <p className="rds-update-toast__text">{title}</p>
      <div className="rds-update-toast__actions">
        <Button kind="tertiary" size="sm" onClick={onDismiss}>
          {dismissLabel}
        </Button>
        <Button kind="primary" size="sm" onClick={onReload}>
          {actionLabel}
        </Button>
      </div>
    </div>
  );
}
