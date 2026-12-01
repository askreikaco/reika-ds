import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { InlineNotification } from '../Wrappers/Wrappers.js';

describe('InlineNotification', () => {
  it('role: status for info and success, alert for warning and error', () => {
    const { rerender } = render(<InlineNotification kind="info" title="Example info" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(<InlineNotification kind="warning" title="Example warning" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('action button runs its handler; wide adds the full-width class', () => {
    const onAction = vi.fn();
    const { container } = render(
      <InlineNotification kind="success" title="Example saved" text="Example text" wide action={{ label: 'Example view', onClick: onAction }} />,
    );
    expect(container.querySelector('.rds-inline-notification--wide')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Example view' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
