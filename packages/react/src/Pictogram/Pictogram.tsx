import type { ReactNode } from 'react';

export interface PictogramProps {
  /** Accessible name. Without it the picture is decorative (aria-hidden). */
  label?: string;
  className?: string;
  children?: ReactNode;
}

// Simple 64px pictograms (no Carbon pictogram exists for passkeys or codes). Colours come from CSS classes
// (--cds-* tokens in _pictogram.scss), never from attributes, so light and dark both work.
function Frame({ label, className, children }: PictogramProps & { children: ReactNode }) {
  return (
    <svg
      className={['rds-pictogram', className ?? ''].filter(Boolean).join(' ')}
      viewBox="0 0 64 64"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      <rect className="rds-pictogram__bg" x="2" y="2" width="60" height="60" />
      {children}
    </svg>
  );
}

// Passkey: a key (round bow, shaft, teeth).
export function PasskeyPictogram(props: PictogramProps) {
  return (
    <Frame {...props}>
      <circle className="rds-pictogram__fg" cx="24" cy="32" r="10" />
      <circle className="rds-pictogram__hole" cx="24" cy="32" r="4" />
      <rect className="rds-pictogram__fg" x="32" y="29" width="22" height="6" />
      <rect className="rds-pictogram__fg" x="45" y="35" width="4" height="7" />
      <rect className="rds-pictogram__fg" x="52" y="35" width="4" height="5" />
    </Frame>
  );
}

// Authenticator app: a phone showing a one-time code.
export function AuthenticatorPictogram(props: PictogramProps) {
  return (
    <Frame {...props}>
      <rect className="rds-pictogram__fg" x="20" y="8" width="24" height="48" />
      <rect className="rds-pictogram__hole" x="24" y="14" width="16" height="36" />
      <rect className="rds-pictogram__fg" x="26" y="22" width="12" height="4" />
      <rect className="rds-pictogram__fg" x="26" y="30" width="12" height="4" />
      <rect className="rds-pictogram__fg" x="26" y="38" width="7" height="4" />
    </Frame>
  );
}

// Email code: an envelope with its flap and a code tag.
export function EmailCodePictogram(props: PictogramProps) {
  return (
    <Frame {...props}>
      <rect className="rds-pictogram__fg" x="8" y="18" width="48" height="30" />
      <path className="rds-pictogram__line" d="M8 18 32 35 56 18" />
      <rect className="rds-pictogram__fg" x="20" y="8" width="24" height="10" />
      <rect className="rds-pictogram__hole" x="23" y="11" width="18" height="4" />
    </Frame>
  );
}
