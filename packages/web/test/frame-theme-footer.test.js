// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RdsAppFrame } from '../src/rds-shell.js';

if (!customElements.get('rds-app-frame')) customElements.define('rds-app-frame', RdsAppFrame);

// prefers-color-scheme stub: dark when dark is true. Listeners are kept so a change can be fired.
let dark = false;
const schemeListeners = new Set();
function stubScheme() {
  window.matchMedia = (query) => {
    return {
      get matches() {
        return query.includes('prefers-color-scheme: dark') ? dark : false;
      },
      media: query,
      addEventListener: (_t, fn) => schemeListeners.add(fn),
      removeEventListener: (_t, fn) => schemeListeners.delete(fn),
    };
  };
}

function mountFrame(attrs = {}, inner = '') {
  const el = document.createElement('rds-app-frame');
  el.setAttribute('app-name', 'Example');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.innerHTML = `<h1>Tasks</h1>${inner}`;
  document.body.append(el);
  return el;
}

describe('rds-app-frame theme', () => {
  beforeEach(() => {
    dark = false;
    schemeListeners.clear();
    stubScheme();
  });
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('system (default) is g10 in light and g100 in dark', () => {
    expect(mountFrame().classList.contains('cds--g10')).toBe(true);
    document.body.replaceChildren();
    dark = true;
    expect(mountFrame().classList.contains('cds--g100')).toBe(true);
  });

  it('theme="system" follows a prefers-color-scheme change while mounted', () => {
    const el = mountFrame({ theme: 'system' });
    expect(el.classList.contains('cds--g10')).toBe(true);
    dark = true;
    for (const fn of schemeListeners) fn({ matches: true });
    expect(el.classList.contains('cds--g100')).toBe(true);
    expect(el.classList.contains('cds--g10')).toBe(false);
  });

  it('theme="light" and theme="dark" ignore the system preference', () => {
    dark = true;
    expect(mountFrame({ theme: 'light' }).classList.contains('cds--g10')).toBe(true);
    document.body.replaceChildren();
    dark = false;
    expect(mountFrame({ theme: 'dark' }).classList.contains('cds--g100')).toBe(true);
  });

  it('the header bar stays in the g100 scope in every theme', () => {
    const el = mountFrame({ theme: 'light' });
    expect(el.querySelector(':scope > div.cds--g100 > header')).not.toBeNull();
  });
});

describe('rds-app-frame side-nav footer slot', () => {
  beforeEach(() => {
    stubScheme();
    window.matchMedia = ((base) => (query) => {
      if (query.includes('min-width: 66rem')) return { matches: true, media: query, addEventListener() {}, removeEventListener() {} };
      return base(query);
    })(window.matchMedia);
  });
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('moves slot="footer" children into the side nav above the collapse row', () => {
    const el = mountFrame({}, '<div slot="footer" class="acct">Account</div>');
    el.nav = { groups: [{ id: 'w', items: [{ id: 'a', label: 'Tasks', href: '#a' }] }] };
    const side = el.querySelector('nav.rds-app-shell__sidenav');
    const footer = side.querySelector('.rds-app-shell__side-footer .acct');
    const toggle = side.querySelector('.rds-app-shell__sidenav-footer');
    expect(footer).not.toBeNull();
    expect(footer.parentElement.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(el.querySelector('main .acct')).toBeNull();
  });

  it('keeps the footer across re-renders (nav changes rebuild the side nav)', () => {
    const el = mountFrame({}, '<div slot="footer" class="acct">Account</div>');
    el.nav = { groups: [{ id: 'w', items: [{ id: 'a', label: 'Tasks', href: '#a' }] }] };
    el.nav = { groups: [{ id: 'w', items: [{ id: 'b', label: 'Docs', href: '#b' }] }] };
    expect(el.querySelectorAll('.acct')).toHaveLength(1);
    expect(el.querySelector('nav.rds-app-shell__sidenav .rds-app-shell__side-footer .acct')).not.toBeNull();
  });
});
