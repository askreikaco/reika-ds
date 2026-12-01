// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RdsAppFrame } from '../src/rds-shell.js';

// Phone viewport below 42rem (672px) for the title rule.
function setViewport(width) {
  window.matchMedia = (query) => {
    let matches = false;
    if (query.includes('max-width: 41.99rem')) matches = width < 672;
    if (query.includes('min-width: 66rem')) matches = width >= 1056;
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
}

function fakeTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    emit(type) {
      for (const fn of listeners.get(type) ?? []) fn({ type });
    },
    count(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
}

const flush = async () => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

function installSw({ waiting = true } = {}) {
  const container = Object.assign(fakeTarget(), { controller: {}, getRegistration: vi.fn() });
  const worker = { state: 'installed', postMessage: vi.fn() };
  const registration = Object.assign(fakeTarget(), { waiting: waiting ? worker : null, installing: null });
  container.getRegistration.mockResolvedValue(registration);
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  return { container, registration, worker };
}

function mountFrame(attrs = {}) {
  const el = document.createElement('rds-app-frame');
  el.setAttribute('app-name', 'Example');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.innerHTML = '<h1 data-rds-page-title>Tasks</h1>';
  document.body.append(el);
  return el;
}

describe('rds-app-frame silent update', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    setViewport(1280);
  });

  afterEach(() => {
    document.body.replaceChildren();
    window.rdsClearBusy('form');
    Reflect.deleteProperty(navigator, 'serviceWorker');
    vi.useRealTimers();
  });

  it('is on by default and reloads only at a route change', async () => {
    if (!customElements.get('rds-app-frame')) customElements.define('rds-app-frame', RdsAppFrame);
    const { worker, registration } = installSw();
    const el = mountFrame();
    await flush();
    expect(worker.postMessage).not.toHaveBeenCalled();
    el.dispatchEvent(new CustomEvent('rds-navigate', { bubbles: true, detail: { href: '#/x' } }));
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(registration).toBeTruthy();
  });

  it('is off with silent-update="off": no registration read, no listeners', async () => {
    const { container, worker } = installSw();
    const el = mountFrame({ 'silent-update': 'off' });
    await flush();
    expect(container.getRegistration).not.toHaveBeenCalled();
    el.dispatchEvent(new CustomEvent('rds-navigate', { bubbles: true }));
    expect(worker.postMessage).not.toHaveBeenCalled();
  });

  it('never reloads while a busy key is set', async () => {
    const { worker } = installSw();
    const el = mountFrame();
    await flush();
    window.rdsMarkBusy('form');
    el.dispatchEvent(new CustomEvent('rds-navigate', { bubbles: true }));
    expect(worker.postMessage).not.toHaveBeenCalled();
    window.rdsClearBusy('form');
    el.dispatchEvent(new CustomEvent('rds-navigate', { bubbles: true }));
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
  });

  it('reloads after 60 s without input', async () => {
    const { worker } = installSw();
    mountFrame();
    await flush();
    vi.advanceTimersByTime(59_000);
    expect(worker.postMessage).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
  });

  it('stops listening when removed from the document', async () => {
    const { container, registration } = installSw();
    const el = mountFrame();
    await flush();
    el.remove();
    expect(container.count('controllerchange')).toBe(0);
    expect(registration.count('updatefound')).toBe(0);
  });
});

describe('phone page title', () => {
  afterEach(() => {
    document.body.replaceChildren();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('marks the frame when the bar shows the title on phone', () => {
    if (!customElements.get('rds-app-frame')) customElements.define('rds-app-frame', RdsAppFrame);
    setViewport(390);
    const el = mountFrame({ 'page-title': 'Tasks' });
    expect(el.classList.contains('rds-app-shell--title-in-bar')).toBe(true);
    expect(el.querySelector('.rds-app-shell__title')?.textContent).toBe('Tasks');
  });

  it('does not mark the frame on desktop', () => {
    setViewport(1280);
    const el = mountFrame({ 'page-title': 'Tasks' });
    expect(el.classList.contains('rds-app-shell--title-in-bar')).toBe(false);
  });
});
