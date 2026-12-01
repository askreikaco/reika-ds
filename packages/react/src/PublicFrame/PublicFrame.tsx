import type { ReactNode } from 'react';
import { Theme } from '@carbon/react';
import { SkipLink } from '../SkipLink/SkipLink.js';

export interface PublicFrameProps {
  /** Wordmark slot in the g100 top bar, for example <img src=".../reika-logo-dark.png" alt="REIKA" />. */
  brand?: ReactNode;
  /** Right side of the top bar (language select, help link). */
  barEnd?: ReactNode;
  /** The page body: usually an AuthCard. Primary actions inside it use the brand modifier (Button brand). */
  children?: ReactNode;
  /** Footer line under the card. */
  footer?: ReactNode;
  /** Skip link text. Default: "Skip to content". */
  skipLabel?: string;
  /** id of the main element the skip link targets. Default: main. */
  mainId?: string;
}

// Signed-out page: skip link, g100 top bar with the wordmark, the content centred at the content width, and a footer.
// Brand green is for signed-out pages only: primary actions inside this frame use brand (Button brand / rds-btn--brand).
export function PublicFrame({ brand, barEnd, children, footer, skipLabel, mainId = 'main' }: PublicFrameProps) {
  return (
    <div className="rk-public">
      <SkipLink href={`#${mainId}`}>{skipLabel}</SkipLink>
      <Theme theme="g100">
        <header className="rk-public-bar">
          <div className="rk-public-bar__brand">{brand}</div>
          {barEnd ? <div className="rk-public-bar__end">{barEnd}</div> : null}
        </header>
      </Theme>
      <main id={mainId} className="rk-public-main">
        {children}
      </main>
      {footer ? <footer className="rk-public-footer">{footer}</footer> : null}
    </div>
  );
}

export interface AuthCardProps {
  /** Logo slot at the top of the card: sits on a g100 plate, so use the white wordmark (reika-logo-dark.png). */
  logo?: ReactNode;
  /** Heading: 28px semibold. */
  title: string;
  children?: ReactNode;
  footer?: ReactNode;
}

// Card for sign-in and similar forms: layer-01, the content width at most, 16px gutters on phone.
export function AuthCard({ logo, title, children, footer }: AuthCardProps) {
  return (
    <section className="rk-public-card">
      {logo ? (
        <Theme theme="g100" className="rk-public-card__logo">
          {logo}
        </Theme>
      ) : null}
      <h1 className="rk-public-card__title">{title}</h1>
      {children ? <div className="rk-public-card__body">{children}</div> : null}
      {footer ? <div className="rk-public-card__foot">{footer}</div> : null}
    </section>
  );
}
