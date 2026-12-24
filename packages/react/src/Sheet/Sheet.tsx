import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Button, ComposedModal, ModalHeader } from '@carbon/react';
import { useIsPhone } from '../internal/useIsPhone.js';

export interface SheetAction {
  label: string;
  onClick: () => void;
}

export interface SheetPrimaryAction extends SheetAction {
  /** Destructive action: danger button. */
  danger?: boolean;
  disabled?: boolean;
  /**
   * Submit handler. Return false, or throw (or reject), to keep the sheet open: a thrown error's message shows in the
   * error slot. Return nothing (or true) to close the sheet through onClose. Pending: the button is disabled.
   */
  onSubmit?: () => boolean | void | Promise<boolean | void>;
}

export interface SheetConfirmValue {
  label: string;
  value: ReactNode;
}

export interface SheetLabels {
  /** Accessible name of the close button in the header. */
  close?: string;
  /** Shown when onSubmit throws and the error has no message. */
  genericError?: string;
}

const DEFAULT_LABELS: Required<SheetLabels> = { close: 'Close', genericError: 'Something went wrong. Try again.' };

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  primary?: SheetPrimaryAction;
  secondary?: SheetAction;
  /** Footer content in place of the primary and secondary buttons (a custom action slot). */
  footer?: ReactNode;
  /** Two equal-width buttons (secondary left, primary right), each taking half the footer. */
  halves?: boolean;
  /** Error slot shown above the footer (controlled). Errors thrown by onSubmit show here too. */
  error?: ReactNode;
  /**
   * modal: centred dialog. bottom: slides up from the bottom edge with a grab handle. panel: right-side panel from
   * 42rem up, full screen below. auto (default): bottom on phone, modal on md and up.
   */
  placement?: 'modal' | 'bottom' | 'panel' | 'auto';
  /** sm: a narrow dialog for a passive switcher (a short list of choices). md: default width. */
  size?: 'sm' | 'md';
  /** Summary of the values the user is about to confirm, shown above the children. */
  confirm?: { values: SheetConfirmValue[] };
  labels?: SheetLabels;
}

const PRIMARY_FOCUS = 'data-modal-primary-focus';
// What counts as a field. The checked option stands for a group of radios or switches.
const FIELDS = ['input', 'select', 'textarea', '[role="combobox"]', '[role="tab"][aria-selected="true"]', '[role="radio"][aria-checked="true"]']
  .map((field) => `${field}:not([type="hidden"], [tabindex="-1"], [readonly], :disabled)`)
  .join(', ');
// Carbon opens the calendar as soon as a date field gets focus, so a sheet does not start there.
const DATE_FIELD = '.cds--date-picker__input';

const dialogOf = (heading: RefObject<HTMLElement>) => heading.current?.closest('[role="dialog"]');

// Gives focus back to the element that had it when the sheet opened. Rendered before the dialog, because effects run in
// that order: by then another sheet that closed at the same moment has given its focus back, and Carbon has not moved it.
function FocusReturn({ open, heading }: { open: boolean; heading: RefObject<HTMLElement> }) {
  const opener = useRef<Element | null>(null);

  // A child with autoFocus takes the focus before useEffect runs, so look once earlier.
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const active = document.activeElement;
    if (!dialogOf(heading)?.contains(active)) opener.current = active;
    return () => (opener.current as HTMLElement | null)?.focus?.();
  }, [open, heading]);

  return null;
}

// On the Close button Carbon's tooltip takes the first Escape for itself, so the sheet would need two. Only for the top
// sheet: Carbon can put the focus on the Close button of a sheet below it, and that one must stay open.
function closeOnFirstEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  const close = (event.target as Element).closest<HTMLElement>('.cds--modal-close');
  if (!close || close.closest('.cds--modal') !== [...document.querySelectorAll('.cds--modal.is-visible')].at(-1)) return;
  event.preventDefault();
  event.stopPropagation();
  close.click();
}

// One dialog for forms, confirmations and filter panels. Built on Carbon ComposedModal, which gives the scrim, Escape
// to close and the focus trap. Focus starts on the first field, or on the title when there is none, and returns to the
// element that opened the sheet. The body scrolls; the footer stays pinned. The bottom and panel placements, and the footer layouts, are this component's own styles.
export function Sheet({
  open,
  onClose,
  title,
  children,
  primary,
  secondary,
  footer,
  halves = false,
  error,
  placement = 'auto',
  size = 'md',
  confirm,
  labels,
}: SheetProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const phone = useIsPhone();
  const resolved: 'modal' | 'bottom' | 'panel' = placement === 'auto' ? (phone ? 'bottom' : 'modal') : placement;
  const bottom = resolved === 'bottom';
  const [pending, setPending] = useState(false);
  const [thrown, setThrown] = useState<string | null>(null);
  const heading = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Carbon focuses the marked element once the sheet is open; without a mark it takes the Close button and shows its
  // tooltip. A layout effect, so the mark is there before Carbon looks. A mark in the children or the footer wins.
  useLayoutEffect(() => {
    if (!open || dialogOf(heading)?.querySelector(`[${PRIMARY_FOCUS}]`)) return undefined;
    // A field that is not on screen cannot take the focus.
    const field = [...(body.current?.querySelectorAll(FIELDS) ?? [])].find((one) => one.checkVisibility?.() ?? true);
    const target = field && !field.matches(DATE_FIELD) ? field : heading.current;
    target?.setAttribute(PRIMARY_FOCUS, '');
    return () => target?.removeAttribute(PRIMARY_FOCUS);
  }, [open]);

  const submit = async () => {
    if (!primary) return;
    if (!primary.onSubmit) {
      primary.onClick();
      return;
    }
    setThrown(null);
    setPending(true);
    try {
      const result = await primary.onSubmit();
      if (result === false) return;
      onClose();
    } catch (err) {
      setThrown(err instanceof Error && err.message ? err.message : L.genericError);
    } finally {
      setPending(false);
    }
  };

  const shownError = error ?? thrown;
  const hasFooter = Boolean(footer || primary || secondary);

  return (
    <>
      <FocusReturn open={open} heading={heading} />
      <ComposedModal
        open={open}
        onClose={() => {
          onClose();
        }}
        size={bottom || resolved === 'panel' ? undefined : size === 'sm' ? 'xs' : 'sm'}
        className={`rds-sheet rds-sheet--${resolved}${size === 'sm' ? ' rds-sheet--sm' : ''}`}
        containerClassName="rds-sheet__container"
        aria-labelledby={titleId}
        onKeyDownCapture={closeOnFirstEscape}
      >
        {bottom ? <span className="rds-sheet__handle" aria-hidden="true" /> : null}
        <ModalHeader
          title={
            <span ref={heading} id={titleId} tabIndex={-1} className="rds-sheet__title">
              {title}
            </span>
          }
          iconDescription={L.close}
        />
        <div ref={body} className="rds-sheet__body">
          {confirm ? (
            <dl className="rds-sheet__confirm">
              {confirm.values.map((item) => (
                <div key={item.label} className="rds-sheet__confirm-row">
                  <dt className="rds-sheet__confirm-label">{item.label}</dt>
                  <dd className="rds-sheet__confirm-value">{item.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {children}
        </div>
        {shownError ? (
          <div className="rds-sheet__error" role="alert">
            {shownError}
          </div>
        ) : null}
        {hasFooter ? (
          <div className={`rds-sheet__footer${halves ? ' rds-sheet__footer--halves' : ''}`}>
            {footer ? (
              footer
            ) : (
              <>
                {secondary ? (
                  <Button kind="secondary" onClick={secondary.onClick}>
                    {secondary.label}
                  </Button>
                ) : null}
                {primary ? (
                  <Button
                    kind={primary.danger ? 'danger' : 'primary'}
                    onClick={submit}
                    disabled={primary.disabled || pending}
                  >
                    {primary.label}
                  </Button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </ComposedModal>
    </>
  );
}
