import {
  cloneElement,
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ElementType,
  type MutableRefObject,
  type ReactElement,
  type Ref,
} from 'react';
import { Checkmark } from '@carbon/icons-react';
import { usePopup } from '../internal/popup.js';

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export interface MenuItem {
  id: string;
  label: string;
  /** Icon before the words, from @carbon/icons-react. */
  icon?: ElementType;
  onSelect?: () => void;
  /** Destructive: danger text. */
  tone?: 'danger';
  disabled?: boolean;
  /** A separator line before this item. */
  divider?: boolean;
  /** radio / checkbox: role menuitemradio / menuitemcheckbox with aria-checked and a check mark. Pass checked. */
  type?: 'radio' | 'checkbox';
  checked?: boolean;
}

export interface MenuProps {
  /** One button element. Menu adds the toggle, aria-haspopup, aria-expanded and aria-controls to it. */
  trigger: ReactElement<Record<string, unknown> & { onClick?: (event: MouseEvent<HTMLElement>) => void; ref?: Ref<HTMLElement> }>;
  items: MenuItem[];
  /** Accessible name of the menu. */
  label: string;
  /** end: the menu lines up with the end edge of the trigger (a button at the right of a row). */
  align?: 'start' | 'end';
}

// Pop-up menu of actions. Opening focuses the first item. Arrow keys move (wrapping), Home and End go to the ends,
// Enter or Space chooses (native button), Escape or Tab closes and Escape returns focus to the trigger. A pointer
// down outside closes it. Choosing an item calls onSelect and returns focus to the trigger.
export function Menu({ trigger, items, label, align = 'start' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  usePopup({ open, onClose: close, triggerRef, panelRef });

  const itemEls = () => [...(panelRef.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)') ?? [])];

  // Focus the first item after the menu renders.
  const openAndFocus = () => {
    setOpen(true);
    requestAnimationFrame(() => itemEls()[0]?.focus());
  };

  const onPanelKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = itemEls();
    if (!list.length) return;
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (index + 1) % list.length : (index - 1 + list.length) % list.length;
      list[next].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      (event.key === 'Home' ? list[0] : list[list.length - 1]).focus();
    } else if (event.key === 'Tab') {
      close(false);
    }
  };

  const original = trigger.props;
  const triggerEl = cloneElement(trigger, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const ref = (trigger as unknown as { ref?: Ref<HTMLElement> }).ref;
      if (typeof ref === 'function') ref(node);
      else if (ref && typeof ref === 'object') (ref as MutableRefObject<HTMLElement | null>).current = node;
    },
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': id,
    onClick: (event: MouseEvent<HTMLElement>) => {
      original.onClick?.(event);
      if (open) close(true);
      else openAndFocus();
    },
  });

  return (
    <span className="rds-menu-wrap">
      {triggerEl}
      {open ? (
        <div ref={panelRef} className={cx('rds-menu', align === 'end' && 'rds-menu--end')} aria-label={label} id={id} onKeyDown={onPanelKey}>
          <div role="menu" aria-label={label}>
            {items.map(({ icon: Icon, ...item }) => (
              <div key={item.id}>
                {item.divider ? <div className="rds-menu__sep" role="separator" /> : null}
                <button
                  type="button"
                  role={item.type ? `menuitem${item.type}` : 'menuitem'}
                  aria-checked={item.type ? Boolean(item.checked) : undefined}
                  tabIndex={-1}
                  disabled={item.disabled}
                  className={cx(
                    'rds-menu__item',
                    item.tone === 'danger' && 'rds-menu__item--danger',
                    item.type && 'rds-menu__item--checkable',
                  )}
                  onClick={() => {
                    close(true);
                    item.onSelect?.();
                  }}
                >
                  {item.type ? <Checkmark aria-hidden="true" className="rds-menu__check" /> : null}
                  {Icon ? <Icon size={16} aria-hidden="true" className="rds-menu__icon" /> : null}
                  {item.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </span>
  );
}
