// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RdsAppFrame, RdsBottomNav, RdsSideNav } from '../src/rds-shell.js';

// Viewport stub: phone below 42rem (672px), desktop from 66rem (1056px). Each query is matched by its text.
function setViewport(width) {
  window.matchMedia = (query) => {
    let matches = false;
    if (query.includes('max-width: 41.99rem')) matches = width < 672;
    if (query.includes('min-width: 66rem')) matches = width >= 1056;
    return { matches, media: query, addEventListener() {}, removeEventListener() {} };
  };
}

const NAV = {
  groups: [
    { id: 'work', label: 'Work', items: [{ id: 'tasks', label: 'Tasks', href: '#/tasks', badge: 4 }, { id: 'docs', label: 'Docs', href: '#/docs', dot: true, badge: 0 }] },
    { id: 'admin', items: [{ id: 'settings', label: 'Settings', href: '#/settings' }] },
  ],
  tabs: [
    { id: 'tasks', label: 'Tasks', href: '#/tasks' },
    { id: 'docs', label: 'Docs', href: '#/docs' },
  ],
  more: { id: 'more', href: '#/more' },
};

const SWITCHER = {
  apps: [
    { id: 'one', label: 'Reika Bot', href: '#/bot', badge: 'open' },
    { id: 'two', label: 'Ledger', href: 'https://ledger.example/', external: true, badge: 'beta' },
  ],
  currentId: 'one',
  signIn: { label: 'Sign in', href: '#/sign-in' },
};

function mountFrame(attrs = {}, props = {}) {
  const el = document.createElement('rds-app-frame');
  el.setAttribute('app-name', attrs.appName ?? 'Example app');
  if (attrs.current !== undefined) el.setAttribute('current', attrs.current);
  if (attrs.persistKey) el.setAttribute('persist-key', attrs.persistKey);
  if (attrs.pageTitle) el.setAttribute('page-title', attrs.pageTitle);
  if (attrs.intercept) el.setAttribute('intercept-links', '');
  if (attrs.taskMode) el.setAttribute('task-mode', '');
  el.nav = props.nav ?? NAV;
  if (props.switcher) el.switcher = props.switcher;
  if (props.back !== undefined) el.back = props.back;
  const headerEnd = document.createElement('span');
  headerEnd.setAttribute('slot', 'header-end');
  headerEnd.className = 'header-action';
  el.append(headerEnd);
  const page = document.createElement('section');
  page.className = 'page-body';
  page.textContent = 'Page body';
  el.append(page);
  document.body.append(el);
  return el;
}

const q = (el, sel) => el.querySelector(sel);

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  setViewport(1200);
});

afterEach(() => {
  delete window.matchMedia;
});

describe('rds-app-frame markup', () => {
  it('renders the AppShell classes around the host, with page content in main', () => {
    const el = mountFrame({ pageTitle: 'Tasks' });
    expect(el.classList.contains('rds-app-shell')).toBe(true);
    expect(el.classList.contains('cds--g10')).toBe(true); // theme defaults to system: light here
    // Header sits in a g100 theme scope, as in the React AppShell; the page title shows in the bar on phone only.
    const header = q(el, ':scope > div.cds--g100 > header.cds--header.rds-app-shell__header');
    expect(header.getAttribute('aria-label')).toBe('Example app');
    expect(q(header, '.rds-app-shell__name').textContent).toBe('Example app');
    expect(header.querySelector('.rds-app-shell__title')).toBeNull();
    expect(q(header, '.rds-app-shell__header-end .header-action')).not.toBeNull();
    const side = q(el, ':scope > nav.cds--side-nav.rds-app-shell__sidenav');
    expect(side.getAttribute('aria-label')).toBe('Main navigation');
    expect(q(side, 'ul.cds--side-nav__items .rds-app-shell__group-title').textContent).toBe('Work');
    expect(q(side, 'li.cds--side-nav__divider')).not.toBeNull();
    expect(q(side, 'a.cds--side-nav__link .rds-app-shell__side-badge .cds--tag.cds--tag--red.cds--tag--sm').textContent).toBe('4');
    expect(side.querySelectorAll('.rds-app-shell__side-badge')).toHaveLength(1);
    const main = q(el, ':scope > main.rds-app-shell__main');
    expect(q(main, '.page-body').textContent).toBe('Page body');
    expect(q(el, '.page-body')).not.toBeNull();
    expect(q(el, '.header-action').closest('header')).toBe(header);
  });

  it('highlights the current item in the side nav and the phone tabs', () => {
    const el = mountFrame({ current: 'docs' });
    expect(q(el, 'a[href="#/docs"].cds--side-nav__link').getAttribute('aria-current')).toBe('page');
    expect(q(el, 'a[href="#/tasks"].cds--side-nav__link').hasAttribute('aria-current')).toBe(false);
    expect(q(el, 'a[href="#/docs"].rds-app-shell__tab--current').getAttribute('aria-current')).toBe('page');
    el.setAttribute('current', 'tasks');
    expect(q(el, 'a[href="#/tasks"].cds--side-nav__link').getAttribute('aria-current')).toBe('page');
    expect(q(el, 'a[href="#/docs"].cds--side-nav__link').hasAttribute('aria-current')).toBe(false);
    expect(q(el, 'a[href="#/tasks"].rds-app-shell__tab--current')).not.toBeNull();
  });

  it('escapes labels and never parses them as markup', () => {
    const el = mountFrame({ appName: '<img src=x onerror=alert(1)>' }, { nav: { groups: [{ items: [{ id: 'a', label: '<b>x</b>', href: '#a' }] }] } });
    expect(q(el, 'img')).toBeNull();
    expect(q(el, 'b')).toBeNull();
    expect(q(el, '.rds-app-shell__name').textContent).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('rail persistence', () => {
  it('starts as a rail below 66rem and expanded from 66rem', () => {
    setViewport(800);
    const tablet = mountFrame({ persistKey: 'demo.nav' });
    expect(q(tablet, '.rds-app-shell__sidenav--rail')).not.toBeNull();
    expect(q(tablet, '.rds-app-shell__main--rail')).not.toBeNull();
    expect(q(tablet, '.rds-app-shell__sidenav-toggle').getAttribute('aria-expanded')).toBe('false');
    tablet.remove();
    setViewport(1200);
    const desk = mountFrame({ persistKey: 'other.nav' });
    expect(q(desk, '.cds--side-nav--expanded')).not.toBeNull();
    expect(q(desk, '.rds-app-shell__sidenav--rail')).toBeNull();
  });

  it('stores the toggled state under persist-key and restores it on the next page', () => {
    setViewport(800);
    const first = mountFrame({ persistKey: 'demo.nav' });
    q(first, '.rds-app-shell__sidenav-toggle').click();
    expect(localStorage.getItem('demo.nav')).toBe('expanded');
    expect(q(first, '.cds--side-nav--expanded')).not.toBeNull();
    expect(q(first, '.rds-app-shell__sidenav-toggle').getAttribute('aria-label')).toBe('Collapse navigation');
    first.remove();
    const second = mountFrame({ persistKey: 'demo.nav' });
    expect(q(second, '.cds--side-nav--expanded')).not.toBeNull();
  });

  it('keeps working when storage throws', () => {
    setViewport(800);
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const el = mountFrame({ persistKey: 'demo.nav' });
    expect(q(el, '.rds-app-shell__sidenav--rail')).not.toBeNull();
    spy.mockRestore();
  });
});

describe('phone and desktop', () => {
  it('shows the bottom tabs on phone only, and the header switch and back by width', () => {
    setViewport(400);
    const phone = mountFrame({ pageTitle: 'Tasks' }, { switcher: SWITCHER, back: { href: '#/home', phoneOnly: true } });
    expect(phone.classList.contains('rds-app-shell--tabs')).toBe(true);
    expect(q(phone, ':scope > nav.rds-app-shell__tabbar').hidden).toBe(false);
    expect(q(phone, '.rds-app-shell__back')).not.toBeNull();
    // Phone keeps the switcher with back (owner rule): switch first, then back.
    expect(q(phone, '.rds-app-shell__switch')).not.toBeNull();
    phone.remove();

    setViewport(1200);
    const desk = mountFrame({}, { switcher: SWITCHER, back: { href: '#/home', phoneOnly: true } });
    expect(desk.classList.contains('rds-app-shell--tabs')).toBe(false);
    expect(q(desk, '.rds-app-shell__back')).toBeNull();
    expect(q(desk, '.rds-app-shell__switch')).not.toBeNull();
  });

  it('switches the phone state when the viewport changes', () => {
    let listener;
    window.matchMedia = (query) => {
      const phone = query.includes('max-width: 41.99rem');
      return {
        get matches() {
          return phone ? window.__phone : false;
        },
        addEventListener(_, fn) {
          if (phone) listener = fn;
        },
        removeEventListener() {},
      };
    };
    window.__phone = false;
    const el = mountFrame({}, {});
    expect(el.classList.contains('rds-app-shell--tabs')).toBe(false);
    window.__phone = true;
    listener();
    expect(el.classList.contains('rds-app-shell--tabs')).toBe(true);
  });

  it('hides the tabs in task mode', () => {
    setViewport(400);
    const el = mountFrame({ taskMode: true });
    expect(el.classList.contains('rds-app-shell--tabs')).toBe(false);
    expect(q(el, ':scope > nav.rds-app-shell__tabbar').hidden).toBe(true);
  });
});

describe('navigation events', () => {
  it('dispatches rds-navigate with the href and cancels the click when intercept-links is set', () => {
    const el = mountFrame({ intercept: true, current: 'tasks' });
    const seen = [];
    el.addEventListener('rds-navigate', (e) => seen.push(e.detail));
    const link = q(el, 'a[href="#/docs"].cds--side-nav__link');
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(seen).toEqual([{ href: '#/docs' }]);
  });

  it('leaves the click alone without intercept-links, and for modifier clicks', () => {
    const el = mountFrame({});
    const seen = [];
    el.addEventListener('rds-navigate', (e) => seen.push(e.detail));
    const link = q(el, 'a[href="#/docs"].cds--side-nav__link');
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    el.setAttribute('intercept-links', '');
    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    link.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(seen).toEqual([]);
  });

  it('calls back.onClick for a button back control', () => {
    setViewport(400);
    const onClick = vi.fn();
    const el = mountFrame({}, { back: { label: 'Up', onClick } });
    q(el, '.rds-app-shell__back').click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(q(el, '.rds-app-shell__back').getAttribute('aria-label')).toBe('Up');
  });
});

describe('switcher', () => {
  it('opens the modal, lists the apps, and closes on Escape with focus back on the switch', () => {
    const el = mountFrame({}, { switcher: SWITCHER });
    const sw = q(el, '.rds-app-shell__switch');
    expect(sw.getAttribute('aria-expanded')).toBe('false');
    sw.click();
    const sw2 = q(el, '.rds-app-shell__switch');
    expect(sw2.getAttribute('aria-expanded')).toBe('true');
    const dialog = q(el, '.rds-app-shell__switcher-modal [role="dialog"]');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.querySelectorAll('.rds-app-shell__switcher-row').length).toBe(3);
    expect(q(dialog, 'a[href="#/bot"]').getAttribute('aria-current')).toBe('page');
    expect(q(dialog, 'a[href="https://ledger.example/"]').getAttribute('target')).toBe('_blank');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(q(el, '.rds-app-shell__switcher-modal')).toBeNull();
    expect(q(el, '.rds-app-shell__switch').getAttribute('aria-expanded')).toBe('false');
  });
});

describe('standalone elements', () => {
  it('rds-side-nav renders from items with current and collapses through persist-key', () => {
    setViewport(1200);
    const nav = document.createElement('rds-side-nav');
    nav.setAttribute('current', 'docs');
    nav.setAttribute('persist-key', 'solo.nav');
    nav.items = NAV.groups;
    document.body.append(nav);
    expect(q(nav, 'a[href="#/docs"]').getAttribute('aria-current')).toBe('page');
    expect(q(nav, 'nav.cds--side-nav.cds--side-nav--expanded')).not.toBeNull();
    q(nav, '.rds-app-shell__sidenav-toggle').click();
    expect(localStorage.getItem('solo.nav')).toBe('rail');
    expect(q(nav, '.rds-app-shell__sidenav--rail')).not.toBeNull();
  });

  it('rds-side-nav accepts a flat item list', () => {
    const nav = document.createElement('rds-side-nav');
    nav.items = [{ id: 'a', label: 'A', href: '#a' }];
    document.body.append(nav);
    expect(q(nav, 'a[href="#a"]')).not.toBeNull();
  });

  it('rds-bottom-nav renders up to four tabs and the more tab, marking the active one', () => {
    const bar = document.createElement('rds-bottom-nav');
    bar.setAttribute('current', 'docs');
    bar.items = [1, 2, 3, 4, 5].map((n) => ({ id: `t${n}`, label: `T${n}`, href: `#t${n}` }));
    bar.more = { id: 'more', href: '#more' };
    bar.moreActive = true;
    document.body.append(bar);
    expect(bar.querySelectorAll('.rds-app-shell__tab-item').length).toBe(5);
    expect(q(bar, 'a[href="#more"]').getAttribute('aria-current')).toBe('page');
    expect(q(bar, 'a[href="#more"] .rds-app-shell__tab-label').textContent).toBe('More');
  });

  it('registers the rk- aliases', () => {
    expect(customElements.get('rk-app-frame')).toBeDefined();
    expect(customElements.get('rk-side-nav')).toBeDefined();
    expect(customElements.get('rk-bottom-nav')).toBeDefined();
    expect(customElements.get('rds-app-frame')).toBe(RdsAppFrame);
    expect(customElements.get('rds-side-nav')).toBe(RdsSideNav);
    expect(customElements.get('rds-bottom-nav')).toBe(RdsBottomNav);
  });
});
