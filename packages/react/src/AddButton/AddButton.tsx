import { useEffect, useRef, useState, type ElementType } from 'react';
import { Button, ContainedList } from '@carbon/react';
import { Add } from '@carbon/icons-react';
import { ListRow } from '../ListRow/ListRow.js';
import { Menu } from '../Menu/Menu.js';
import { Sheet } from '../Sheet/Sheet.js';
import { useIsPhone } from '../internal/useIsPhone.js';

export interface AddOption {
  id: string;
  /** What is added, for example "Contract". */
  label: string;
  /** Icon before the words, from @carbon/icons-react. */
  icon?: ElementType;
  onClick: () => void;
}

export interface AddButtonProps {
  /** What this person can add here, already filtered by their rights. Empty: no button. One: opens it directly. */
  options: AddOption[];
  /** Text on desktop, title of the list, accessible name on phone. */
  label?: string;
  disabled?: boolean;
  /** Size of the desktop button. */
  size?: 'sm' | 'md' | 'lg';
}

// Smaller moves are a shaking finger or the bounce at the end of a page, not a change of direction.
const SCROLL_STEP = 8;

// True while the person scrolls down; false again on the way up and at the top.
function useScrollingDown(enabled: boolean): boolean {
  const [down, setDown] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) return undefined;
    last.current = window.scrollY;
    const onScroll = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, end > 0 ? Math.min(window.scrollY, end) : window.scrollY);
      if (y > 0 && Math.abs(y - last.current) < SCROLL_STEP) return;
      setDown(y > last.current);
      last.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      setDown(false);
    };
  }, [enabled]);

  return enabled && down;
}

// The one Add button of a page. Desktop: a button with words, and a menu when there is more than one thing to add.
// Phone: it floats at the bottom right, above the bottom bar, and the choices open in a sheet from the bottom.
export function AddButton({ options, label = 'Add', disabled = false, size = 'md' }: AddButtonProps) {
  const phone = useIsPhone();
  const [open, setOpen] = useState(false);
  const hidden = useScrollingDown(phone);

  if (options.length === 0) return null;
  const only = options.length === 1 ? options[0] : null;
  // One choice without a text of its own: the name says what is added, and still starts with the words on the button.
  const name = only && only.label !== label && !label.includes(only.label) ? `${label}: ${only.label}` : label;

  if (!phone) {
    const button = (
      <Button kind="primary" size={size} renderIcon={Add} disabled={disabled} aria-label={name === label ? undefined : name} onClick={only?.onClick} className="rds-add__button">
        {label}
      </Button>
    );
    if (only) return <span className="rds-add">{button}</span>;
    return (
      <span className="rds-add">
        <Menu
          trigger={button}
          label={label}
          align="end"
          items={options.map(({ id, label: text, icon, onClick }) => ({ id, label: text, icon, onSelect: onClick }))}
        />
      </span>
    );
  }

  return (
    <>
      <div className={hidden ? 'rds-add rds-add--float rds-add--hidden' : 'rds-add rds-add--float'}>
        <Button
          kind="primary"
          size="lg"
          hasIconOnly
          renderIcon={Add}
          iconDescription={name}
          tooltipPosition="top"
          tooltipAlignment="end"
          disabled={disabled}
          aria-haspopup={only ? undefined : 'dialog'}
          aria-expanded={only ? undefined : open}
          onClick={only ? only.onClick : () => setOpen(true)}
          className="rds-add__button"
        />
      </div>
      {only ? null : (
        <Sheet open={open} onClose={() => setOpen(false)} title={label} placement="bottom">
          <ContainedList label="" aria-label={label} kind="on-page" className="rds-add__list">
            {options.map(({ id, label: text, icon: Icon, onClick }) => (
              <ListRow
                key={id}
                title={text}
                leading={Icon ? <Icon size={20} aria-hidden="true" /> : undefined}
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
              />
            ))}
          </ContainedList>
        </Sheet>
      )}
    </>
  );
}
