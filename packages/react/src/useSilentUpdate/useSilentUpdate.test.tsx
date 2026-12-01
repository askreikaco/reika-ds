import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { clearBusy, markBusy, useSilentUpdate } from './useSilentUpdate.js';

type Listener = (event?: unknown) => void;

// Minimal EventTarget stand-in for ServiceWorker, ServiceWorkerRegistration and the container.
function fakeTarget() {
  const listeners = new Map<string, Set<Listener>>();
  return {
    addEventListener: (type: string, fn: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: Listener) => {
      listeners.get(type)?.delete(fn);
    },
    emit: (type: string) => {
      for (const fn of listeners.get(type) ?? []) fn({ type });
    },
    listenerCount: (type: string) => listeners.get(type)?.size ?? 0,
  };
}

function setup(opts: { waiting?: boolean } = {}) {
  const container = Object.assign(fakeTarget(), { controller: {} as object | null });
  const worker = { state: 'installed', postMessage: vi.fn(), ...fakeTarget() };
  const registration = Object.assign(fakeTarget(), {
    waiting: opts.waiting ? worker : null,
    installing: null as unknown,
  });
  Object.assign(container, { getRegistration: vi.fn(async () => registration) });
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  const reload = vi.fn();
  vi.stubGlobal('location', { ...window.location, reload });
  return { container, registration, worker, reload };
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('useSilentUpdate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    clearBusy('form-a');
    clearBusy('form-b');
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('does nothing when service workers are unavailable', async () => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    const { result } = renderHook(() => useSilentUpdate());
    expect(() => result.current.notifyRouteChange()).not.toThrow();
  });

  it('does not reload when a worker is installed but no safe moment has come', async () => {
    const { registration, worker, reload } = setup();
    renderHook(() => useSilentUpdate());
    await flush();
    const installing = { state: 'installing', postMessage: vi.fn(), ...fakeTarget() };
    registration.installing = installing;
    registration.emit('updatefound');
    installing.state = 'installed';
    installing.emit('statechange');
    await flush();
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('activates the waiting worker on a route change and reloads on controllerchange', async () => {
    const { container, worker, reload } = setup({ waiting: true });
    const { result } = renderHook(() => useSilentUpdate());
    await flush();
    act(() => result.current.notifyRouteChange());
    await flush();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).not.toHaveBeenCalled();
    act(() => container.emit('controllerchange'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads while a form is busy, and waits for the next safe moment', async () => {
    const { worker } = setup({ waiting: true });
    const { result } = renderHook(() => useSilentUpdate());
    await flush();
    markBusy('form-a');
    act(() => result.current.notifyRouteChange());
    await flush();
    expect(worker.postMessage).not.toHaveBeenCalled();
    clearBusy('form-a');
    act(() => result.current.notifyRouteChange());
    await flush();
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
  });

  it('keeps waiting while any busy key is still set', async () => {
    const { worker } = setup({ waiting: true });
    const { result } = renderHook(() => useSilentUpdate());
    await flush();
    markBusy('form-a');
    markBusy('form-b');
    clearBusy('form-a');
    act(() => result.current.notifyRouteChange());
    await flush();
    expect(worker.postMessage).not.toHaveBeenCalled();
  });

  it('honours canReload and skips the reload when it resolves false', async () => {
    const { worker } = setup({ waiting: true });
    const canReload = vi.fn(async () => false);
    const { result } = renderHook(() => useSilentUpdate({ canReload }));
    await flush();
    act(() => result.current.notifyRouteChange());
    await flush();
    expect(canReload).toHaveBeenCalled();
    expect(worker.postMessage).not.toHaveBeenCalled();
  });

  it('reloads after 60 s without input', async () => {
    const { worker } = setup({ waiting: true });
    renderHook(() => useSilentUpdate());
    await flush();
    act(() => vi.advanceTimersByTime(59_000));
    expect(worker.postMessage).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1_000));
    await flush();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('input restarts the 60 s idle window', async () => {
    const { worker } = setup({ waiting: true });
    renderHook(() => useSilentUpdate());
    await flush();
    act(() => vi.advanceTimersByTime(50_000));
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    act(() => vi.advanceTimersByTime(50_000));
    expect(worker.postMessage).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(10_000));
    await flush();
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
  });

  it('reloads when the page is visible again after 5 minutes hidden', async () => {
    const { worker } = setup({ waiting: true });
    renderHook(() => useSilentUpdate({ idleMs: 10_000_000 }));
    await flush();
    const visibility = vi.spyOn(document, 'visibilityState', 'get');
    visibility.mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    act(() => vi.advanceTimersByTime(299_000));
    visibility.mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await flush();
    expect(worker.postMessage).not.toHaveBeenCalled();
    visibility.mockReturnValue('hidden');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    act(() => vi.advanceTimersByTime(300_000));
    visibility.mockReturnValue('visible');
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    await flush();
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    visibility.mockRestore();
  });

  it('removes its listeners on unmount', async () => {
    const { container, registration } = setup({ waiting: true });
    const { unmount } = renderHook(() => useSilentUpdate());
    await flush();
    unmount();
    expect(container.listenerCount('controllerchange')).toBe(0);
    expect(registration.listenerCount('updatefound')).toBe(0);
  });
});
