import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast, MAX_VISIBLE } from './Toast.js';

let api: ReturnType<typeof useToast>;
function Probe() {
  api = useToast();
  return null;
}
function setup() {
  return render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );
}

describe('Toast queue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('closes after the timeout, and the region is polite', () => {
    setup();
    expect(document.querySelector('.rds-toast-region')).toHaveAttribute('aria-live', 'polite');
    act(() => {
      api.show({ title: 'Example saved', timeout: 1000 });
    });
    expect(screen.getByText('Example saved')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByText('Example saved')).toBeNull();
  });

  it('shows at most MAX_VISIBLE and promotes the queue in order', () => {
    setup();
    act(() => {
      for (let i = 1; i <= MAX_VISIBLE + 1; i += 1) api.show({ title: `Example ${i}`, timeout: 0 });
    });
    expect(screen.queryByText('Example 4')).toBeNull();
    act(() => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    });
    expect(screen.getByText('Example 4')).toBeInTheDocument();
  });

  it('hover pauses the timer and leaving restarts it with the remaining time', () => {
    setup();
    act(() => {
      api.show({ title: 'Example hold', timeout: 1000 });
    });
    const el = screen.getByRole('status');
    act(() => {
      vi.advanceTimersByTime(600);
      fireEvent.mouseEnter(el);
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Example hold')).toBeInTheDocument();
    act(() => {
      fireEvent.mouseLeave(el);
      vi.advanceTimersByTime(400);
    });
    expect(screen.queryByText('Example hold')).toBeNull();
  });

  it('the action runs and closes the toast', () => {
    setup();
    const onUndo = vi.fn();
    act(() => {
      api.show({ title: 'Example deleted', action: { label: 'Example undo', onClick: onUndo }, timeout: 0 });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Example undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Example deleted')).toBeNull();
  });
});
