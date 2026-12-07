import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Popover } from './Popover.js';

function setup() {
  return render(
    <>
      <Popover trigger={<button type="button">Example filters</button>} label="Example panel">
        <p>Example panel body</p>
      </Popover>
      <p>Example outside</p>
    </>,
  );
}

describe('Popover', () => {
  it('toggles on the trigger, and the panel is named and linked with aria-controls', () => {
    setup();
    const trigger = screen.getByRole('button', { name: 'Example filters' });
    expect(screen.queryByText('Example panel body')).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getByText('Example panel body')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('dialog', { name: 'Example panel' });
    expect(trigger).toHaveAttribute('aria-controls', panel.id);
    fireEvent.click(trigger);
    expect(screen.queryByText('Example panel body')).toBeNull();
  });

  it('closes on Escape with focus back on the trigger, and on a pointer down outside', () => {
    setup();
    const trigger = screen.getByRole('button', { name: 'Example filters' });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Example panel body')).toBeNull();
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    fireEvent.pointerDown(screen.getByText('Example outside'));
    expect(screen.queryByText('Example panel body')).toBeNull();
  });

  it('keeps the panel open for a pointer down inside it', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Example filters' }));
    fireEvent.pointerDown(screen.getByText('Example panel body'));
    expect(screen.getByText('Example panel body')).toBeInTheDocument();
  });
});
