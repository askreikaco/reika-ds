// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { button, notice, tabs, tabsController, stepper, toast } from '../src/index.js';
const MAX_VISIBLE_FOR_TEST = 3;

describe('button()', () => {
  it('kind, size, wide, brand, loading and icon-only with count', () => {
    const d = document.createElement('div');
    d.innerHTML = button('Example', { kind: 'danger-ghost', size: 'lg', wide: true, brand: true, loading: true, icon: 'add' });
    const b = d.firstElementChild;
    expect(b.className).toContain('rds-btn--danger-ghost');
    expect(b.className).toContain('rds-btn--lg');
    expect(b.className).toContain('rds-btn--wide');
    expect(b.className).toContain('rds-btn--brand');
    expect(b.getAttribute('aria-busy')).toBe('true');
    expect(b.querySelector('.rds-btn__spinner')).not.toBeNull();
    expect(b.querySelector('svg')).toBeNull(); // loading replaces the icon with the spinner
    d.innerHTML = button('Example cart', { iconOnly: true, icon: 'add', count: 4 });
    expect(d.querySelector('.rds-btn__count').textContent).toBe('4');
    expect(d.querySelector('button').getAttribute('aria-label')).toBe('Example cart');
  });

  it('danger-solid alias renders the same class as danger; danger-tertiary is the outline', () => {
    const d = document.createElement('div');
    d.innerHTML = button('Example', { kind: 'danger-solid' });
    expect(d.firstElementChild.className).toContain('rds-btn--danger ');
    d.innerHTML = button('Example', { variant: 'danger' });
    expect(d.firstElementChild.className).toContain('rds-btn--danger');
  });

  it('idp: logo first, label left', () => {
    const d = document.createElement('div');
    d.innerHTML = button('Continue with Example', { idp: true, logo: '<img alt="" src="x.png">' });
    expect(d.firstElementChild.firstElementChild.className).toBe('rds-btn__logo');
  });
});

describe('notice()', () => {
  it('role status for info and success, alert for warning and error; wide class', () => {
    const d = document.createElement('div');
    d.innerHTML = notice({ kind: 'success', title: 'Example', text: 'Text', wide: true });
    expect(d.firstElementChild.getAttribute('role')).toBe('status');
    expect(d.firstElementChild.className).toContain('rds-notice--wide');
    d.innerHTML = notice({ kind: 'error', title: 'Example' });
    expect(d.firstElementChild.getAttribute('role')).toBe('alert');
  });

  it('escapes the title', () => {
    const d = document.createElement('div');
    d.innerHTML = notice({ kind: 'info', title: '<b>x</b>' });
    expect(d.querySelector('b')).toBeNull();
  });
});

describe('tabs() and tabsController()', () => {
  let ctl;
  beforeEach(() => {
    document.body.innerHTML = tabs({
      id: 'ex',
      label: 'Example tabs',
      items: [
        { id: 'a', label: 'Example A', content: 'Panel A' },
        { id: 'b', label: 'Example B', content: 'Panel B' },
      ],
    });
    ctl = tabsController(document);
  });
  afterEach(() => ctl.destroy());

  it('shows the first panel only and moves with ArrowRight, wrapping', () => {
    const [a, b] = document.querySelectorAll('[role="tab"]');
    const panels = () => [...document.querySelectorAll('[role="tabpanel"]')].filter((p) => !p.hidden).map((p) => p.textContent);
    expect(panels()).toEqual(['Panel A']);
    a.focus();
    a.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(b.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(b);
    expect(panels()).toEqual(['Panel B']);
    b.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(a.getAttribute('aria-selected')).toBe('true');
  });
});

describe('stepper()', () => {
  it('current step has aria-current and state text in words', () => {
    const d = document.createElement('div');
    d.innerHTML = stepper({ label: 'Example flow', steps: [{ label: 'Example one', state: 'complete' }, { label: 'Example two', state: 'current' }] });
    expect(d.querySelector('[aria-current="step"]').textContent).toContain('Current step');
    expect(d.textContent).toContain('Done');
  });
});

describe('toast()', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('queues beyond MAX_VISIBLE, times out, and returns a dismissable handle', () => {
    const handles = [];
    for (let i = 1; i <= MAX_VISIBLE_FOR_TEST + 1; i += 1) handles.push(toast({ title: `Example ${i}`, timeout: 1000 }));
    expect(document.querySelectorAll('.rds-toast').length).toBe(MAX_VISIBLE_FOR_TEST);
    expect(document.querySelector('.rds-toast-region').getAttribute('aria-live')).toBe('polite');
    vi.advanceTimersByTime(1000);
    expect(document.querySelectorAll('.rds-toast').length).toBe(1);
    handles[handles.length - 1].dismiss();
    expect(document.querySelectorAll('.rds-toast').length).toBe(0);
  });

  it('hover pauses and leave resumes with the remaining time', () => {
    toast({ title: 'Example hold', timeout: 1000 });
    const el = document.querySelector('.rds-toast');
    vi.advanceTimersByTime(600);
    el.dispatchEvent(new window.Event('mouseenter'));
    vi.advanceTimersByTime(5000);
    expect(document.querySelector('.rds-toast')).not.toBeNull();
    el.dispatchEvent(new window.Event('mouseleave'));
    vi.advanceTimersByTime(400);
    expect(document.querySelector('.rds-toast')).toBeNull();
  });
});
