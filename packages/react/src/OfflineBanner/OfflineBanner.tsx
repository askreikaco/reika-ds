export interface OfflineBannerProps {
  /** Shows the banner only while true. The caller watches the network. */
  offline: boolean;
  /** Banner text, for example "You are offline. Changes wait until you reconnect." */
  title: string;
}

// Presentational banner for lost connectivity. Renders nothing while online.
export function OfflineBanner({ offline, title }: OfflineBannerProps) {
  if (!offline) return null;
  return (
    <div role="status" className="rds-offline-banner">
      <p className="rds-offline-banner__text">{title}</p>
    </div>
  );
}
