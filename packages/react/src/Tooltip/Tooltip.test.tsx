import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Tooltip } from './Tooltip.js';

describe('Tooltip', () => {
  it('shows on pointer enter and links the trigger with aria-describedby', () => {
    render(
      <Tooltip content="Example hint">
        <button type="button" aria-label="Example copy">
          C
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Example copy' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.pointerEnter(trigger);
    const bubble = screen.getByRole('tooltip');
    expect(bubble).toHaveTextContent('Example hint');
    expect(trigger).toHaveAttribute('aria-describedby', bubble.id);
  });

  it('shows on keyboard focus; Escape hides it, and it returns on the next focus', () => {
    render(
      <Tooltip content="Example hint">
        <button type="button">Example save</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'Example save' });
    act(() => trigger.focus());
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(trigger).not.toHaveAttribute('aria-describedby');
    act(() => trigger.blur());
    act(() => trigger.focus());
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });
});
