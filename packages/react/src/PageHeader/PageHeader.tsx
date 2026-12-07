import type { ReactNode } from 'react';
import { Button } from '@carbon/react';
import { ArrowLeft } from '@carbon/icons-react';
import { DefaultLink, type LinkComponent } from '../internal/link.js';
import { useShellContext } from '../internal/shellContext.js';

export type PageHeaderBack = { label: string } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

export interface PageHeaderCrumb {
  label: string;
  href: string;
}

export interface PageHeaderLabels {
  /** Accessible name of the breadcrumb navigation. */
  breadcrumb?: string;
}

const DEFAULT_LABELS: Required<PageHeaderLabels> = { breadcrumb: 'Breadcrumb' };

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  back?: PageHeaderBack;
  /** Small secondary line under the title (status, dates, owner). */
  meta?: ReactNode;
  /** Right side: buttons or links. */
  actions?: ReactNode;
  /** Trail above the title; the last item is the current page. */
  breadcrumb?: PageHeaderCrumb[];
  /** 1 renders an h1 (page), 2 renders an h2 (section within a page). */
  level?: 1 | 2;
  /**
   * Phone only: hides the visible title (it stays for screen readers). Default: true inside AppShell when
   * the shell shows the title in its header bar, false otherwise.
   */
  hideTitleOnPhone?: boolean;
  /** Renders the back link and breadcrumb links. Default: a plain anchor. */
  linkAs?: LinkComponent;
  /** Built-in strings, English by default. The back link text is passed in back.label. */
  labels?: PageHeaderLabels;
}

// Page title row: optional breadcrumb, back link, title, subtitle, meta and actions.
export function PageHeader({
  title,
  subtitle,
  back,
  meta,
  actions,
  breadcrumb,
  level = 1,
  hideTitleOnPhone,
  linkAs: Link = DefaultLink,
  labels,
}: PageHeaderProps) {
  const Heading = level === 1 ? 'h1' : 'h2';
  const lastIndex = breadcrumb ? breadcrumb.length - 1 : -1;
  const shell = useShellContext();
  const hidePhone = hideTitleOnPhone ?? shell.phoneTitleInBar;
  const titleClass = [`rds-page-header__title`, `rds-page-header__title--${level}`, hidePhone && 'rds-page-header__title--phone-hidden']
    .filter(Boolean)
    .join(' ');

  return (
    <header className="rds-page-header">
      {breadcrumb && breadcrumb.length > 0 ? (
        <nav className="rds-page-header__breadcrumb" aria-label={labels?.breadcrumb ?? DEFAULT_LABELS.breadcrumb}>
          <ol className="cds--breadcrumb">
            {breadcrumb.map((crumb, index) => {
              const current = index === lastIndex;
              return (
                <li
                  key={`${crumb.href}-${index}`}
                  className={current ? 'cds--breadcrumb-item cds--breadcrumb-item--current' : 'cds--breadcrumb-item'}
                >
                  <Link href={crumb.href} aria-current={current ? "page" : undefined}>
                    {crumb.label}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}
      <div className="rds-page-header__row">
        <div className="rds-page-header__main">
          {back ? (
            back.href !== undefined ? (
              <Link href={back.href} className="cds--btn cds--btn--ghost cds--btn--sm rds-page-header__back">
                <ArrowLeft size={16} aria-hidden="true" />
                {back.label}
              </Link>
            ) : (
              <Button kind="ghost" size="sm" onClick={back.onClick} renderIcon={ArrowLeft} className="rds-page-header__back">
                {back.label}
              </Button>
            )
          ) : null}
          <Heading className={titleClass}>{title}</Heading>
          {subtitle ? <p className="rds-page-header__subtitle">{subtitle}</p> : null}
          {meta ? <p className="rds-page-header__meta">{meta}</p> : null}
        </div>
        {actions ? <div className="rds-page-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
