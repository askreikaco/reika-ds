import { useId, useState, type ReactNode } from 'react';
import { Modal, Tag } from '@carbon/react';
import { ChevronRight, Logout } from '@carbon/icons-react';
import { DefaultLink, type LinkComponent } from '../internal/link.js';
import type { IconComponent } from '../AppShell/types.js';

const ICON_ROW = 20;
const ICON_CHEVRON = 16;

// Two-letter initials from a name: first and last word, or the first two letters of one word.
export function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  const first = Array.from(parts[0])[0] ?? '';
  const last = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

export interface AccountCardProps {
  name: string;
  email: string;
  /** Shown after the email, separated by a dot (for example the role). */
  roleLabel?: string;
  /** Account page link. */
  href: string;
  linkAs?: LinkComponent;
}

// Account card at the top of a More page: avatar with initials, name, email and role, linking to the account.
export function AccountCard({ name, email, roleLabel, href, linkAs: Link = DefaultLink }: AccountCardProps) {
  const shown = name.trim() || email;
  return (
    <Link href={href} className="rds-more__account">
      <span className="rds-more__avatar" aria-hidden="true">
        {initialsOf(shown)}
      </span>
      <span className="rds-more__account-text">
        <span className="rds-more__name">{shown}</span>
        <span className="rds-more__email">{roleLabel ? `${email} · ${roleLabel}` : email}</span>
      </span>
      <ChevronRight size={ICON_CHEVRON} aria-hidden="true" className="rds-more__chevron" />
    </Link>
  );
}

export interface MoreSectionProps {
  /** Section label, shown above the card of rows (sentence case). */
  label: string;
  children?: ReactNode;
}

// Group of More rows under a label. The label names the region for screen readers.
export function MoreSection({ label, children }: MoreSectionProps) {
  const id = useId();
  return (
    <section className="rds-more__section" aria-labelledby={id}>
      <p id={id} className="rds-more__section-label">
        {label}
      </p>
      <div className="rds-more__group">{children}</div>
    </section>
  );
}

export interface MoreRowProps {
  icon?: IconComponent;
  label: string;
  meta?: string;
  /** Row is a link when set (rendered through linkAs). */
  href?: string;
  /** Row is a button when set and there is no href. */
  onClick?: () => void;
  /** Count or text in a red Tag. A number shows only when above zero. */
  badge?: number | string;
  /** Inert row with a grey tag (for features not yet open). */
  disabled?: boolean;
  /** Text of the disabled tag. */
  disabledLabel?: string;
  linkAs?: LinkComponent;
}

// One row of a More list. Disabled: inert, aria-disabled, grey tag. Otherwise a link (href) or a button (onClick).
export function MoreRow({ icon: Icon, label, meta, href, onClick, badge, disabled = false, disabledLabel = 'Coming soon', linkAs: Link = DefaultLink }: MoreRowProps) {
  const showBadge = typeof badge === 'number' ? badge > 0 : Boolean(badge);
  const body = (
    <>
      {Icon ? (
        <span className="rds-more__tile" aria-hidden="true">
          <Icon size={ICON_ROW} />
        </span>
      ) : null}
      <span className="rds-more__label">
        <span className="rds-more__label-main">{label}</span>
        {meta ? <span className="rds-more__meta">{meta}</span> : null}
      </span>
      {showBadge ? (
        <Tag type="red" size="sm" className="rds-more__badge">
          {String(badge)}
        </Tag>
      ) : null}
      {disabled ? (
        <Tag type="gray" size="sm" className="rds-more__badge">
          {disabledLabel}
        </Tag>
      ) : (
        <ChevronRight size={ICON_CHEVRON} aria-hidden="true" className="rds-more__chevron" />
      )}
    </>
  );
  if (disabled) {
    return (
      <div className="rds-more__row rds-more__row--disabled" aria-disabled="true">
        {body}
      </div>
    );
  }
  if (href !== undefined) {
    return (
      <Link href={href} className="rds-more__row">
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className="rds-more__row" onClick={onClick}>
      {body}
    </button>
  );
}

export interface SignOutRowLabels {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface SignOutRowProps {
  label: string;
  onSignOut: () => void;
  /** Asks first in a danger modal. Without it the click signs out at once. */
  confirm?: SignOutRowLabels;
}

// Sign-out button at the foot of a More page. With confirm, a danger modal asks before onSignOut runs.
export function SignOutRow({ label, onSignOut, confirm }: SignOutRowProps) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" className="rds-more__signout" onClick={() => (confirm ? setAsking(true) : onSignOut())}>
        <Logout size={ICON_ROW} aria-hidden="true" />
        {label}
      </button>
      {confirm && asking ? (
        <Modal
          open
          danger
          size="xs"
          modalHeading={confirm.title}
          primaryButtonText={confirm.confirmLabel}
          secondaryButtonText={confirm.cancelLabel}
          onRequestClose={() => setAsking(false)}
          onSecondarySubmit={() => setAsking(false)}
          onRequestSubmit={() => {
            setAsking(false);
            onSignOut();
          }}
        >
          <p>{confirm.body}</p>
        </Modal>
      ) : null}
    </>
  );
}
