import {
  cloneElement,
  useCallback,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { usePopup } from '../internal/popup.js';

interface TriggerProps {
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  ref?: Ref<HTMLElement>;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
}

export interface PopoverProps {
  /** One button element. Popover adds the toggle, aria-expanded and aria-controls to it. */
  trigger: ReactElement<TriggerProps & Record<string, unknown>>;
  /** Panel content: any content (filters, a summary, a short form). */
  children: ReactNode;
  /** Accessible name of the panel. */
  label: string;
  /** Panel edge: start (default) or end, aligned to the trigger's end edge. */
  placement?: 'bottom-start' | 'bottom-end';
  /** Controlled open state. Omit to let Popover manage it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

// Anchored panel: a toggle button and a panel beside it. Closes on Escape (focus back to the trigger), on a pointer
// down outside, and on a second click on the trigger. Flips above the trigger at the bottom of the viewport.
export function Popover({ trigger, children, label, placement = 'bottom-start', open: controlled, onOpenChange }: PopoverProps) {
  const [internal, setInternal] = useState(false);
  const open = controlled ?? internal;
  const id = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlled === undefined) setInternal(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );

  const close = useCallback(
    (returnFocus: boolean) => {
      setOpen(false);
      if (returnFocus) triggerRef.current?.focus();
    },
    [setOpen],
  );

  usePopup({ open, onClose: close, triggerRef, panelRef, placement });

  const original = trigger.props;
  const triggerEl = cloneElement(trigger, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const ref = (trigger as unknown as { ref?: Ref<HTMLElement> }).ref;
      if (typeof ref === 'function') ref(node);
      else if (ref && typeof ref === 'object') (ref as MutableRefObject<HTMLElement | null>).current = node;
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      original.onClick?.(event);
      setOpen(!open);
    },
    'aria-expanded': open,
    'aria-controls': id,
  });

  return (
    <span className="rds-popover">
      {triggerEl}
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-label={label}
        className="rds-popover__panel"
        hidden={!open}
        data-placement={placement}
      >
        {open ? children : null}
      </div>
    </span>
  );
}
