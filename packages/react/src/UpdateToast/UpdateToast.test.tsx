import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UpdateToast } from './UpdateToast.js';

describe('UpdateToast', () => {
  it('renders nothing while closed', () => {
    const { container } = render(<UpdateToast open={false} title="Example update" actionLabel="Example reload" onReload={vi.fn()} onDismiss={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('reload and dismiss call their handlers', () => {
    const onReload = vi.fn();
    const onDismiss = vi.fn();
    render(<UpdateToast open title="Example update" actionLabel="Example reload" onReload={onReload} onDismiss={onDismiss} />);
    expect(screen.getByRole('status')).toHaveTextContent('Example update');
    fireEvent.click(screen.getByRole('button', { name: 'Example reload' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
