import { useEffect, useLayoutEffect, type RefObject } from 'react';

// Shared behaviour of Popover and Menu: while open, a pointer down outside the panel and its trigger closes it, and
// Escape closes it and returns focus to the trigger. After opening, the panel flips above the trigger when it would
// leave the viewport below, and aligns to the trigger's end when it would leave on the right.
export function usePopup({
  open,
  onClose,
  triggerRef,
  panelRef,
  placement = 'bottom-start',
}: {
  open: boolean;
  onClose: (returnFocus: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  placement?: 'bottom-start' | 'bottom-end';
}): void {
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent | MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      onClose(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
      }
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open, onClose, panelRef, triggerRef]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    if (!open || !panel || !trigger || typeof window === 'undefined') return;
    panel.classList.remove('rds-popover__panel--up', 'rds-popover__panel--end');
    const t = trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const spaceBelow = window.innerHeight - t.bottom;
    const spaceAbove = t.top;
    if (p.height > spaceBelow && spaceAbove > spaceBelow) panel.classList.add('rds-popover__panel--up');
    const endAligned = placement === 'bottom-end';
    if (endAligned || p.left + p.width > window.innerWidth) panel.classList.add('rds-popover__panel--end');
  }, [open, panelRef, triggerRef, placement]);
}
