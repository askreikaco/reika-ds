import { cloneElement, useEffect, useId, useState, type ReactElement, type ReactNode } from 'react';

export interface TooltipProps {
  /** Short text (one line or two). Must not hold anything needed to act. */
  content: ReactNode;
  /** One element that already has its own accessible name (an icon button, a link). */
  children: ReactElement<Record<string, unknown>>;
}

// Hint bubble on pointer hover and keyboard focus. The trigger gets aria-describedby while the bubble exists. Escape
// hides the bubble until the pointer leaves or focus moves away.
export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hover || focus) && !dismissed;

  useEffect(() => {
    if (!visible) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  const original = children.props as Record<string, unknown> & {
    onPointerEnter?: (e: unknown) => void;
    onPointerLeave?: (e: unknown) => void;
    onFocus?: (e: unknown) => void;
    onBlur?: (e: unknown) => void;
    'aria-describedby'?: string;
  };
  const describedBy = [original['aria-describedby'], visible ? id : undefined].filter(Boolean).join(' ') || undefined;

  const trigger = cloneElement(children, {
    'aria-describedby': describedBy,
    onPointerEnter: (e: unknown) => {
      original.onPointerEnter?.(e);
      setHover(true);
      setDismissed(false);
    },
    onPointerLeave: (e: unknown) => {
      original.onPointerLeave?.(e);
      setHover(false);
      setDismissed(false);
    },
    onFocus: (e: unknown) => {
      original.onFocus?.(e);
      setFocus(true);
      setDismissed(false);
    },
    onBlur: (e: unknown) => {
      original.onBlur?.(e);
      setFocus(false);
      setDismissed(false);
    },
  });

  return (
    <span className="rds-tipwrap">
      {trigger}
      {visible ? (
        <span role="tooltip" id={id} className="rds-tooltip">
          {content}
        </span>
      ) : null}
    </span>
  );
}
