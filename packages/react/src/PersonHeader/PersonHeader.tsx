import type { ReactNode } from 'react';
import { ArrowLeft } from '@carbon/icons-react';
import { Avatar } from '../Avatar/Avatar.js';
import { Button } from '../Button/Button.js';
import { StatusTag, type StatusTone } from '../StatusTag/StatusTag.js';
import { DefaultLink, type LinkComponent } from '../internal/link.js';
import { initialsOf } from '../MoreList/MoreList.js';

export interface PersonHeaderTag {
  label: string;
  tone: StatusTone;
}

export type PersonHeaderBack = { label: string } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

export interface PersonHeaderProps {
  name: string;
  avatarSrc?: string;
  /** Default: initialsOf(name). */
  initials?: string;
  /** Joined with " · " on one line under the name. */
  meta?: string[];
  tags?: PersonHeaderTag[];
  /** Desktop: right of the row. Phone: a full-width row below. */
  actions?: ReactNode;
  /** Link above the row. */
  back?: PersonHeaderBack;
  /** Renders the back link when it has an href. Default: a plain anchor. */
  linkAs?: LinkComponent;
}

// Person title block: optional back link, avatar beside the name, meta and status tags, actions on the right
// (desktop) or as a full-width row (phone).
export function PersonHeader({ name, avatarSrc, initials, meta, tags, actions, back, linkAs: Link = DefaultLink }: PersonHeaderProps) {
  const metaLine = meta && meta.length > 0 ? meta.join(' · ') : null;

  return (
    <header className="rds-person-header">
      {back ? (
        <div className="rds-person-header__back">
          {back.href !== undefined ? (
            <Link href={back.href} className="rds-person-header__back-link">
              {back.label}
            </Link>
          ) : (
            <Button kind="ghost" size="sm" icon={ArrowLeft} onClick={back.onClick}>
              {back.label}
            </Button>
          )}
        </div>
      ) : null}
      <div className="rds-person-header__main">
        <Avatar name={name} src={avatarSrc} initials={initials ?? initialsOf(name)} size="lg" />
        <div className="rds-person-header__text">
          <h1 className="rds-person-header__name">{name}</h1>
          {metaLine ? <p className="rds-person-header__meta">{metaLine}</p> : null}
          {tags && tags.length > 0 ? (
            <div className="rds-person-header__tags">
              {tags.map((tag) => (
                <StatusTag key={tag.label} tone={tag.tone}>
                  {tag.label}
                </StatusTag>
              ))}
            </div>
          ) : null}
        </div>
        {actions ? <div className="rds-person-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
