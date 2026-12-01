import type { ReactNode } from 'react';
import { ArrowLeft, Launch } from '@carbon/icons-react';
import { DefaultLink, type LinkComponent } from '../internal/link.js';

export type RecordHeaderBack = { label: string } & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

export interface RecordHeaderExternal {
  label: string;
  href: string;
}

export interface RecordHeaderLabels {
  /** Read to screen readers after the external link text. */
  newTab?: string;
}

export interface RecordHeaderProps {
  title: string;
  /** Back link above the title, for example "← Listings". */
  back?: RecordHeaderBack;
  /** Status and category tags (Tag or StatusTag), in a row under the title. */
  tags?: ReactNode;
  /** Link to the record outside the app. Opens in a new tab. */
  external?: RecordHeaderExternal;
  /** Action buttons on the right (phone: below the title). */
  actions?: ReactNode;
  /** Renders the back link. Default: a plain anchor. */
  linkAs?: LinkComponent;
  labels?: RecordHeaderLabels;
}

// Header of one record (a listing, a case, an order): back link, title with an external link beside it, tags, actions.
export function RecordHeader({ title, back, tags, external, actions, linkAs: Link = DefaultLink, labels }: RecordHeaderProps) {
  const newTab = labels?.newTab ?? 'opens in a new tab';
  return (
    <header className="rds-record-header">
      {back ? (
        back.href !== undefined ? (
          <Link href={back.href} className="rds-record-header__back">
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </Link>
        ) : (
          <button type="button" className="rds-record-header__back" onClick={back.onClick}>
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </button>
        )
      ) : null}
      <div className="rds-record-header__row">
        <div className="rds-record-header__main">
          <div className="rds-record-header__title-row">
            <h1 className="rds-record-header__title">{title}</h1>
            {external ? (
              <a className="rds-link rds-record-header__ext" href={external.href} target="_blank" rel="noopener noreferrer">
                {external.label}
                <Launch size={16} aria-hidden="true" />
                <span className="rds-vh"> ({newTab})</span>
              </a>
            ) : null}
          </div>
          {tags ? <div className="rds-record-header__tags">{tags}</div> : null}
        </div>
        {actions ? <div className="rds-record-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
