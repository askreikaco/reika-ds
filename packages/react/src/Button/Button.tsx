import type { ButtonHTMLAttributes, ComponentType, ReactNode } from 'react';
import { Badge } from '../Badge/Badge.js';

// One button for every REIKA app. Markup and classes match button() in @reika-ds/web, so both render the same
// (styles: components/_button.scss). Kinds follow Carbon: primary, secondary, tertiary, ghost, danger (red fill, the
// default danger look), danger-tertiary (red outline), danger-ghost (red text). danger-solid is an alias of danger (HUB).
// Sizes: sm 32px, md 44px, lg 48px; sm gets 44px on coarse pointers.
export type ButtonKind = 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'danger' | 'danger-tertiary' | 'danger-ghost' | 'danger-solid';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonIconProps {
  size?: number | string;
  'aria-hidden'?: boolean | 'true' | 'false';
  className?: string;
}

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  kind?: ButtonKind;
  size?: ButtonSize;
  /** Full width; the label stays left, the trailing icon at the end edge. */
  wide?: boolean;
  /** Icon only: square button. `label` becomes the accessible name (required). */
  iconOnly?: boolean;
  /** Count badge on an icon-only button (shown when greater than 0). */
  count?: number;
  /** Icon component (Carbon icon). Trailing in text buttons; the only content in icon-only buttons. */
  icon?: ComponentType<ButtonIconProps>;
  /** Spinner in place of the icon, aria-busy, and clicks blocked. */
  loading?: boolean;
  /** Signed-out pages only (public and auth): brand green primary. */
  brand?: boolean;
  /** Identity-provider button: full width, 48px, logo on the left. Use with `logo`. */
  idp?: boolean;
  /** Logo for idp buttons (20px slot). */
  logo?: ReactNode;
  /** Accessible name for icon-only buttons. */
  label?: string;
  children?: ReactNode;
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function Button({
  kind = 'primary',
  size = 'md',
  wide = false,
  iconOnly = false,
  count,
  icon: Icon,
  loading = false,
  brand = false,
  idp = false,
  logo,
  label,
  className,
  type = 'button',
  disabled,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  if (iconOnly && !label) throw new Error('rds: Button with iconOnly needs a label (accessible name)');
  const classes = cx(
    'rds-btn',
    `rds-btn--${kind === 'danger-solid' ? 'danger' : kind}`,
    `rds-btn--${size}`,
    wide && !idp && 'rds-btn--wide',
    iconOnly && 'rds-btn--icon',
    brand && 'rds-btn--brand',
    idp && 'rds-btn--idp',
    className,
  );
  const spinner = <span className="rds-btn__spinner" aria-hidden="true" />;
  const icon = Icon ? (
    <span className="rds-btn__icon" aria-hidden="true">
      <Icon size={20} aria-hidden="true" />
    </span>
  ) : null;
  const showCount = iconOnly && count !== undefined && count > 0;

  const button = (
    <button
      {...rest}
      type={type}
      className={classes}
      disabled={disabled}
      aria-busy={loading ? true : undefined}
      aria-label={iconOnly ? label : rest['aria-label']}
      title={iconOnly ? label : rest.title}
      onClick={loading ? (e) => e.preventDefault() : onClick}
    >
      {idp ? <span className="rds-btn__logo" aria-hidden="true">{logo}</span> : null}
      {iconOnly ? (
        loading ? spinner : icon
      ) : (
        <>
          <span className="rds-btn__label">{children}</span>
          {loading ? spinner : icon}
        </>
      )}
    </button>
  );
  // The count is the shared Badge (rds-badge, styles _badge.scss), pinned to the button's top-right corner.
  if (!showCount) return button;
  return (
    <span className="rds-badge-anchor">
      {button}
      <Badge count={count ?? 0} tone="danger" />
    </span>
  );
}
