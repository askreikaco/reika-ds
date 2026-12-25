import { useId, type ComponentType, type ElementType, type ReactNode } from 'react';
import { Button, Checkbox, ContainedListItem, OverflowMenu, OverflowMenuItem } from '@carbon/react';
import { ChevronDown, ChevronRight, Warning } from '@carbon/icons-react';

export interface ListRowMenuItem {
  id: string;
  label: string;
  onClick: () => void;
  /** Error colour for destructive items. */
  danger?: boolean;
}

/** One of the two choices of a row, for example Approve and Refuse. */
export interface ListRowChoice {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/** A small icon link of a row, for example write or call. */
export interface ListRowLink {
  icon: ComponentType<{ size?: number | string }>;
  /** Accessible name, shown on hover. Say what it opens and for whom. */
  label: string;
  href: string;
}

export interface ListRowProps {
  title: string;
  /** Left slot: thumbnail, icon, Avatar or initials. */
  leading?: ReactNode;
  /** Sizes the leading slot to a 2.5rem tile (thumbnails, crest tiles). */
  tile?: boolean;
  /** Secondary line under the title. */
  meta?: ReactNode;
  /** Small tags at the start of the second line, before meta (for example a StatusTag). */
  tags?: ReactNode;
  /** Right side, before end (for example a StatusTag or Badge). */
  badge?: ReactNode;
  /** Right side, last slot: amount or tag. */
  end?: ReactNode;
  /** Second line at the right, under end (for example a date). */
  endMeta?: ReactNode;
  /** Two lines at most: the title and the second line end with an ellipsis, and end stays beside them on a phone. */
  truncate?: boolean;
  chevron?: boolean;
  /** Overflow (⋯) menu on the right. */
  menu?: ListRowMenuItem[];
  /** Accessible name of the ⋯ button. */
  menuLabel?: string;
  /** Text button on the right (for example "Pay"). Use instead of chevron or menu. */
  action?: { label: string; onClick: () => void };
  /** Two equal choices for the row (Approve, Refuse): both outlined, 44px, at the right on desktop, side by side under
   *  the text on phone. Their accessible names carry the row title. The row itself is then not a link or a button. */
  choices?: [ListRowChoice, ListRowChoice];
  /** Icon links at the right, 44px each. They stay outside the row's own link or button, so both can be pressed. */
  links?: ListRowLink[];
  /** Makes the whole row a link. */
  href?: string;
  /** Makes only the title a link (the row is not a link). */
  titleHref?: string;
  /** Element used for the links (default 'a'). Pass a router adapter to navigate client-side, for example one wrapping react-router's Link. */
  linkAs?: ElementType;
  /** Makes the row a button. */
  onClick?: () => void;
  /** Checkbox before the leading slot. The row is then not a whole-row link. Selection is the checkbox's checked state
   *  (role checkbox); the row carries no aria-selected, because aria-selected is only valid in a listbox, grid or tree. */
  selectable?: boolean;
  selected?: boolean;
  onSelectChange?: (checked: boolean) => void;
  /** Accessible name of the checkbox. */
  selectLabel?: string;
  /** Form name and value of the checkbox (a bulk form posts name=value without JS). */
  selectName?: string;
  selectValue?: string;
  /** Disclosure: the row opens a panel below it (native details/summary). */
  details?: ReactNode;
  /** dense: tighter padding. danger: error colour and warning icon (same as error). ghost: accent title, no emphasis. */
  variant?: 'default' | 'dense' | 'danger' | 'ghost';
  density?: 'default' | 'compact';
  muted?: boolean;
  disabled?: boolean;
  /** Marks the row as failed: error colour and warning icon. */
  error?: boolean;
}

const ICON_SIZE = 16;

// One row in a ContainedList (render rows inside a ul). Built on ContainedListItem.
// Interactive rows (href, titleHref, onClick, menu, action) get a focus ring and a 44px minimum height.
export function ListRow({
  title,
  leading,
  tile = false,
  meta,
  tags,
  badge,
  end,
  endMeta,
  truncate = false,
  chevron = false,
  menu,
  menuLabel = 'Row actions',
  action,
  choices,
  links,
  href,
  titleHref,
  linkAs = 'a',
  onClick,
  selectable = false,
  selected = false,
  onSelectChange,
  selectLabel = 'Select row',
  selectName,
  selectValue,
  details,
  variant = 'default',
  density = 'default',
  muted = false,
  disabled = false,
  error = false,
}: ListRowProps) {
  const checkId = useId();
  const danger = error || variant === 'danger';
  const interactive = Boolean(href || onClick) && !disabled && !selectable && !choices;
  const classes = [
    'rds-list-row',
    `rds-list-row--${density === 'compact' || variant === 'dense' ? 'compact' : 'default'}`,
    variant === 'dense' ? 'rds-list-row--dense' : '',
    variant === 'ghost' ? 'rds-list-row--ghost' : '',
    interactive ? 'rds-list-row--interactive' : '',
    truncate ? 'rds-list-row--truncate' : '',
    choices ? 'rds-list-row--choices' : '',
    links && links.length > 0 ? 'rds-list-row--links' : '',
    tile ? 'rds-list-row--tile' : '',
    muted ? 'rds-list-row--muted' : '',
    disabled ? 'rds-list-row--disabled' : '',
    danger ? 'rds-list-row--error' : '',
    selected ? 'rds-list-row--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const check = selectable ? (
    <Checkbox
      id={checkId}
      labelText={selectLabel}
      hideLabel
      name={selectName}
      value={selectValue}
      checked={selected}
      disabled={disabled}
      className="rds-list-row__check"
      onChange={(_e, { checked }) => onSelectChange?.(Boolean(checked))}
    />
  ) : null;

  const titleNode = titleHref && !disabled ? (
    <a className="rds-list-row__title-link" href={titleHref}>
      {title}
    </a>
  ) : (
    title
  );

  const body = (
    <span className="rds-list-row__body">
      {check || leading ? (
        <span className="rds-list-row__leading">
          {check}
          {leading}
        </span>
      ) : null}
      <span className="rds-list-row__main">
        <span className="rds-list-row__title" title={truncate ? title : undefined}>
          {titleNode}
        </span>
        {tags ? (
          <span className="rds-list-row__second">
            <span className="rds-list-row__tags">{tags}</span>
            {meta ? <span className="rds-list-row__meta">{meta}</span> : null}
          </span>
        ) : meta ? (
          <span className="rds-list-row__meta">{meta}</span>
        ) : null}
      </span>
      {danger ? <Warning size={ICON_SIZE} className="rds-list-row__error-icon" aria-hidden="true" /> : null}
      {badge ? <span className="rds-list-row__badge">{badge}</span> : null}
      {endMeta ? (
        <span className="rds-list-row__side">
          {end ? <span className="rds-list-row__end">{end}</span> : null}
          <span className="rds-list-row__end-meta">{endMeta}</span>
        </span>
      ) : end ? (
        <span className="rds-list-row__end">{end}</span>
      ) : null}
      {action ? (
        <Button kind="ghost" size="sm" className="rds-list-row__action" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
      {choices ? (
        <span className="rds-list-row__choices">
          {choices.map((choice) => (
            <Button
              key={choice.label}
              kind="tertiary"
              size="md"
              className="rds-list-row__choice"
              aria-label={`${choice.label}: ${title}`}
              disabled={disabled || choice.disabled}
              onClick={choice.onClick}
            >
              {choice.label}
            </Button>
          ))}
        </span>
      ) : null}
      {menu && menu.length > 0 ? (
        <OverflowMenu size="md" flipped iconDescription={menuLabel} aria-label={menuLabel} className="rds-list-row__menu">
          {menu.map((item) => (
            <OverflowMenuItem key={item.id} itemText={item.label} isDelete={item.danger} onClick={item.onClick} />
          ))}
        </OverflowMenu>
      ) : null}
      {chevron ? <ChevronRight size={ICON_SIZE} className="rds-list-row__chevron" aria-hidden="true" /> : null}
    </span>
  );

  const linkButtons =
    links && links.length > 0 ? (
      <span className="rds-list-row__links">
        {links.map((link) => (
          <Button
            key={link.href}
            kind="ghost"
            size="md"
            hasIconOnly
            renderIcon={link.icon}
            iconDescription={link.label}
            tooltipPosition="left"
            href={link.href}
            className="rds-list-row__link"
          />
        ))}
      </span>
    ) : undefined;

  if (details !== undefined) {
    return (
      <ContainedListItem className={classes}>
        <details className="rds-list-row__disc">
          <summary className="rds-list-row__summary">{body}</summary>
          <div className="rds-list-row__more">{details}</div>
        </details>
      </ContainedListItem>
    );
  }

  if (href && !disabled && !selectable && !choices) {
    const LinkAs = linkAs;
    return (
      <ContainedListItem className={classes} action={linkButtons}>
        <LinkAs className="rds-list-row__hit" href={href}>
          {body}
        </LinkAs>
      </ContainedListItem>
    );
  }
  if (onClick && !selectable && !choices) {
    return (
      <ContainedListItem className={classes} onClick={onClick} disabled={disabled} action={linkButtons}>
        {body}
      </ContainedListItem>
    );
  }
  return (
    <ContainedListItem className={classes} aria-disabled={disabled ? 'true' : undefined} action={linkButtons}>
      {body}
    </ContainedListItem>
  );
}

export interface ListRowGroupProps {
  /** Group header text. */
  title: string;
  count?: number;
  expanded: boolean;
  onToggle: () => void;
  /** id of the element that holds the group's rows (aria-controls). */
  controls: string;
}

// Group header with an expand toggle (aria-expanded, aria-controls). Rows of the group go in the same ul, after it.
export function ListRowGroupHeader({ title, count, expanded, onToggle, controls }: ListRowGroupProps) {
  return (
    <ContainedListItem className="rds-list-row rds-list-row--group">
      <button type="button" className="rds-list-row__group-toggle" aria-expanded={expanded} aria-controls={controls} onClick={onToggle}>
        <span className="rds-list-row__group-title">{title}</span>
        {count !== undefined ? <span className="rds-list-row__group-count">{count}</span> : null}
        <ChevronDown size={ICON_SIZE} className="rds-list-row__group-caret" aria-hidden="true" />
      </button>
    </ContainedListItem>
  );
}
