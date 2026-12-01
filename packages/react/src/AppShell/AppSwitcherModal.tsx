import { Modal, Tag } from '@carbon/react';
import { ChevronRight, Launch, Login } from '@carbon/icons-react';
import type { LinkComponent } from '../internal/link.js';
import type { AppShellSwitcher, SwitcherApp, SwitcherBadge } from './types.js';

export interface SwitcherLabels {
  apps: string;
  badgeOpen: string;
  badgeAdmin: string;
  badgeBeta: string;
}

const BADGE_TYPE: Record<string, 'blue' | 'purple' | 'teal' | 'gray'> = {
  open: 'blue',
  admin: 'purple',
  beta: 'teal',
};

export interface AppSwitcherModalProps {
  switcher: AppShellSwitcher;
  linkAs: LinkComponent;
  labels: SwitcherLabels;
  onClose: () => void;
}

function badgeText(badge: SwitcherBadge, labels: SwitcherLabels): string {
  if (badge === 'open') return labels.badgeOpen;
  if (badge === 'admin') return labels.badgeAdmin;
  if (badge === 'beta') return labels.badgeBeta;
  return badge;
}

function isAbsolute(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

// Body of one switcher row: icon, name and subtitle, and the end (badge, launch or chevron).
function RowBody({ app, labels }: { app: SwitcherApp; labels: SwitcherLabels }) {
  const Icon = app.icon;
  // Tile: the app's icon, or its first letter when it has none.
  return (
    <>
      {Icon ? (
        <span className="rds-app-shell__switcher-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      ) : (
        <span className="rds-app-shell__switcher-icon rds-app-shell__switcher-tile" aria-hidden="true">
          {app.label.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span className="rds-app-shell__switcher-text">
        <span className="rds-app-shell__switcher-name">{app.label}</span>
        {app.subtitle ? <span className="rds-app-shell__switcher-sub">{app.subtitle}</span> : null}
      </span>
      <span className="rds-app-shell__switcher-end">
        {app.badge !== undefined ? (
          <Tag type={BADGE_TYPE[app.badge] ?? 'gray'} size="sm">
            {badgeText(app.badge, labels)}
          </Tag>
        ) : app.external ? (
          <Launch size={16} aria-hidden="true" />
        ) : (
          <ChevronRight size={16} aria-hidden="true" />
        )}
      </span>
    </>
  );
}

// Carbon passive modal listing the apps. Rows use linkAs; external apps and absolute sign-in URLs are plain anchors.
export function AppSwitcherModal({ switcher, linkAs: Link, labels, onClose }: AppSwitcherModalProps) {
  return (
    <Modal open passiveModal size="sm" className="rds-app-shell__switcher-modal" modalHeading={labels.apps} onRequestClose={onClose}>
      <ul className="rds-app-shell__switcher-list">
        {switcher.apps.map((app) => {
          const current = app.id === switcher.currentId;
          const className = 'rds-app-shell__switcher-row';
          return (
            <li key={app.id}>
              {app.external ? (
                <a href={app.href} className={className} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                  <RowBody app={app} labels={labels} />
                </a>
              ) : (
                <Link href={app.href} className={className} aria-current={current ? 'page' : undefined} onClick={onClose}>
                  <RowBody app={app} labels={labels} />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {switcher.signIn ? (
        <div className="rds-app-shell__switcher-signin">
          {isAbsolute(switcher.signIn.href) ? (
            <a href={switcher.signIn.href} className="rds-app-shell__switcher-row" onClick={onClose}>
              <SignInBody label={switcher.signIn.label} />
            </a>
          ) : (
            <Link href={switcher.signIn.href} className="rds-app-shell__switcher-row" onClick={onClose}>
              <SignInBody label={switcher.signIn.label} />
            </Link>
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function SignInBody({ label }: { label: string }) {
  return (
    <>
      <span className="rds-app-shell__switcher-icon" aria-hidden="true">
        <Login size={20} />
      </span>
      <span className="rds-app-shell__switcher-text">
        <span className="rds-app-shell__switcher-name">{label}</span>
      </span>
      <span className="rds-app-shell__switcher-end">
        <ChevronRight size={16} aria-hidden="true" />
      </span>
    </>
  );
}
