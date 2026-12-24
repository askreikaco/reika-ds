import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Sheet } from './Sheet.js';
import { setViewport } from '../../test/viewport.js';

const baseProps = { open: true, title: 'Example sheet', onClose: () => {} };

describe('Sheet', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => setViewport('desktop'));

  it('open: shows title, children and footer buttons', () => {
    render(
      <Sheet {...baseProps} primary={{ label: 'Example save', onClick: () => {} }} secondary={{ label: 'Example cancel', onClick: () => {} }}>
        Example body
      </Sheet>,
    );
    expect(screen.getByRole('heading', { name: 'Example sheet' })).toBeInTheDocument();
    expect(screen.getByText('Example body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Example save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Example cancel' })).toBeInTheDocument();
    expect(document.querySelector('.rds-sheet')).toHaveClass('is-visible');
  });

  it('closed: the dialog is not visible', () => {
    render(<Sheet {...baseProps} open={false}>Example body</Sheet>);
    expect(document.querySelector('.rds-sheet')).not.toHaveClass('is-visible');
  });

  it('starts on the first field, not on the Close button', () => {
    render(
      <Sheet {...baseProps}>
        <button type="button">Example help</button>
        <input type="hidden" />
        <input aria-label="Example fixed" readOnly />
        <input aria-label="Example field" />
      </Sheet>,
    );
    expect(screen.getByRole('textbox', { name: 'Example field' })).toHaveFocus();
  });

  it('skips a field that is not on screen', () => {
    // jsdom has no layout, so it has no checkVisibility either.
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'checkVisibility');
    Object.defineProperty(Element.prototype, 'checkVisibility', {
      configurable: true,
      value(this: Element) {
        return this.closest('[style*="display: none"]') === null;
      },
    });
    try {
      render(
        <Sheet {...baseProps}>
          <div style={{ display: 'none' }}>
            <input aria-label="Example hidden" />
          </div>
          <input aria-label="Example field" />
        </Sheet>,
      );
      expect(screen.getByRole('textbox', { name: 'Example field' })).toHaveFocus();
    } finally {
      if (original) Object.defineProperty(Element.prototype, 'checkVisibility', original);
      else delete (Element.prototype as Partial<Element>).checkVisibility;
    }
  });

  it('skips the input behind a file button, which Tab cannot reach', () => {
    render(
      <Sheet {...baseProps}>
        <input type="file" tabIndex={-1} aria-label="Example file" />
        <input aria-label="Example field" />
      </Sheet>,
    );
    expect(screen.getByRole('textbox', { name: 'Example field' })).toHaveFocus();
  });

  it('starts on a marked button in the footer', () => {
    render(
      <Sheet
        {...baseProps}
        footer={
          <button type="button" data-modal-primary-focus>
            Example cancel
          </button>
        }
      >
        <input aria-label="Example field" />
      </Sheet>,
    );
    expect(screen.getByRole('button', { name: 'Example cancel' })).toHaveFocus();
  });

  it('starts on the title when there is no field', () => {
    render(<Sheet {...baseProps}>Example body</Sheet>);
    expect(screen.getByText('Example sheet')).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Close' })).not.toHaveFocus();
  });

  it('starts on the title when the first field would open a calendar', () => {
    render(
      <Sheet {...baseProps}>
        <input aria-label="Example day" className="cds--date-picker__input" />
      </Sheet>,
    );
    expect(screen.getByText('Example sheet')).toHaveFocus();
  });

  it('starts where the caller marks it', () => {
    render(
      <Sheet {...baseProps}>
        <input aria-label="Example first" />
        <input aria-label="Example second" data-modal-primary-focus />
      </Sheet>,
    );
    expect(screen.getByRole('textbox', { name: 'Example second' })).toHaveFocus();
  });

  it('Escape closes through onClose (Carbon behaviour)', () => {
    const onClose = vi.fn();
    render(<Sheet {...baseProps} onClose={onClose}>Example body</Sheet>);
    fireEvent.keyDown(document.querySelector('.rds-sheet') as HTMLElement, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('header close button calls onClose and has the labels.close name', () => {
    const onClose = vi.fn();
    render(<Sheet {...baseProps} onClose={onClose} labels={{ close: 'Example close' }}>Example body</Sheet>);
    fireEvent.click(screen.getByRole('button', { name: 'Example close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('primary and secondary call their handlers; danger and disabled apply to the primary button', () => {
    const onPrimary = vi.fn();
    const onSecondary = vi.fn();
    const { unmount } = render(
      <Sheet {...baseProps} primary={{ label: 'Example delete', onClick: onPrimary, danger: true }} secondary={{ label: 'Example keep', onClick: onSecondary }}>
        Example body
      </Sheet>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Example delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Example keep' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Example delete' })).toHaveClass('cds--btn--danger');
    unmount();

    render(<Sheet {...baseProps} primary={{ label: 'Example save', onClick: onPrimary, disabled: true }}>Example body</Sheet>);
    expect(screen.getByRole('button', { name: 'Example save' })).toBeDisabled();
  });

  it('confirm lists each label and value', () => {
    render(
      <Sheet {...baseProps} confirm={{ values: [{ label: 'Example amount', value: '100' }, { label: 'Example date', value: '2026-01-02' }] }}>
        Example body
      </Sheet>,
    );
    const terms = Array.from(document.querySelectorAll('.rds-sheet__confirm-label')).map((node) => node.textContent);
    expect(terms).toEqual(['Example amount', 'Example date']);
    expect(screen.getByText('2026-01-02')).toBeInTheDocument();
  });

  it('placement auto: modal on desktop, bottom on phone (grab handle and bottom class)', () => {
    const { unmount } = render(<Sheet {...baseProps}>Example body</Sheet>);
    expect(document.querySelector('.rds-sheet')).toHaveClass('rds-sheet--modal');
    expect(document.querySelector('.rds-sheet__handle')).toBeNull();
    unmount();

    setViewport('phone');
    render(<Sheet {...baseProps}>Example body</Sheet>);
    expect(document.querySelector('.rds-sheet')).toHaveClass('rds-sheet--bottom');
    expect(document.querySelector('.rds-sheet__handle')).not.toBeNull();
    expect(document.querySelector('.rds-sheet__container')).not.toBeNull();
  });

  it('an explicit placement wins over the viewport', () => {
    setViewport('phone');
    render(<Sheet {...baseProps} placement="modal">Example body</Sheet>);
    expect(document.querySelector('.rds-sheet')).toHaveClass('rds-sheet--modal');
  });

  it('the dialog is named by the title', () => {
    render(<Sheet {...baseProps}>Example body</Sheet>);
    expect(screen.getByRole('dialog', { name: 'Example sheet' })).toBeInTheDocument();
  });

  it.each([
    ['the title', <p key="text">Example body</p>],
    ['a field', <input key="field" aria-label="Example field" />],
    // eslint-disable-next-line jsx-a11y/no-autofocus
    ['a child with autoFocus', <input key="auto" aria-label="Example field" autoFocus />],
  ])('mounted open, focus on %s: gives focus back to the opener', (_name, body) => {
    render(<button type="button">Example opener</button>);
    const opener = screen.getByRole('button', { name: 'Example opener' });
    opener.focus();
    const { unmount } = render(<Sheet {...baseProps}>{body}</Sheet>);
    expect(opener).not.toHaveFocus();
    unmount();
    expect(opener).toHaveFocus();
  });

  it('opened and closed by its prop: gives focus back to the opener', () => {
    render(<button type="button">Example opener</button>);
    const opener = screen.getByRole('button', { name: 'Example opener' });
    const { rerender } = render(<Sheet {...baseProps} open={false}>Example body</Sheet>);
    opener.focus();
    rerender(<Sheet {...baseProps}>Example body</Sheet>);
    expect(screen.getByText('Example sheet')).toHaveFocus();
    rerender(<Sheet {...baseProps} open={false}>Example body</Sheet>);
    expect(opener).toHaveFocus();
  });

  it.each([['kept closed'], ['mounted open']])('one sheet opens as another closes (%s): focus ends on the first opener', (how) => {
    render(<button type="button">Example opener</button>);
    const opener = screen.getByRole('button', { name: 'Example opener' });
    const pair = (step: 0 | 1 | 2 | 3) => (
      <>
        <Sheet {...baseProps} title="Example first" open={step === 1}>
          <input aria-label="Example field" />
        </Sheet>
        {how === 'kept closed' || step === 2 ? <Sheet {...baseProps} title="Example second" open={step === 2} /> : null}
      </>
    );
    const { rerender } = render(pair(0));
    opener.focus();
    rerender(pair(1));
    expect(screen.getByRole('textbox', { name: 'Example field' })).toHaveFocus();
    rerender(pair(2));
    expect(screen.getByText('Example second')).toHaveFocus();
    rerender(pair(3));
    expect(opener).toHaveFocus();
  });

  it('one Escape closes the sheet when the Close button has focus', () => {
    const onClose = vi.fn();
    render(<Sheet {...baseProps} onClose={onClose}>Example body</Sheet>);
    const close = screen.getByRole('button', { name: 'Close' });
    act(() => close.focus());
    expect(document.querySelector('.rds-sheet .cds--tooltip')).toHaveClass('cds--popover--open');
    fireEvent.keyDown(close, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape on the Close button closes the top sheet only', () => {
    const closeLower = vi.fn();
    function Pair() {
      const [upper, setUpper] = useState(true);
      return (
        <>
          <Sheet {...baseProps} title="Example lower" onClose={closeLower} />
          {upper ? <Sheet {...baseProps} title="Example upper" onClose={() => setUpper(false)} labels={{ close: 'Example close' }} /> : null}
        </>
      );
    }
    render(<Pair />);
    const close = screen.getByRole('button', { name: 'Example close' });
    // Focus by mouse: the tooltip stays shut, so it does not hold the key back.
    fireEvent.mouseDown(close);
    act(() => close.focus());
    // In a browser the upper sheet is gone before the key gets to the document, where the lower one listens.
    const further = vi.fn();
    document.addEventListener('keydown', further);
    fireEvent.keyDown(close, { key: 'Escape' });
    document.removeEventListener('keydown', further);
    expect(further).not.toHaveBeenCalled();
    expect(screen.queryByText('Example upper')).toBeNull();
    expect(closeLower).not.toHaveBeenCalled();
  });

  it('Escape on the Close button of a lower sheet leaves that sheet open', () => {
    const closeLower = vi.fn();
    const closeUpper = vi.fn();
    render(
      <>
        <Sheet {...baseProps} title="Example lower" onClose={closeLower} labels={{ close: 'Example close' }} />
        <Sheet {...baseProps} title="Example upper" onClose={closeUpper} />
      </>,
    );
    const close = screen.getByRole('button', { name: 'Example close' });
    fireEvent.mouseDown(close);
    act(() => close.focus());
    fireEvent.keyDown(close, { key: 'Escape' });
    expect(closeLower).not.toHaveBeenCalled();
    expect(closeUpper).toHaveBeenCalledTimes(1);
  });

  it('other keys on the Close button do not close the sheet', () => {
    const onClose = vi.fn();
    render(<Sheet {...baseProps} onClose={onClose}>Example body</Sheet>);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'Tab' });
    expect(onClose).not.toHaveBeenCalled();
  });
});
