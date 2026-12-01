// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { RdsAppFrame } from '../src/rds-shell.js';

if (!customElements.get('rds-app-frame')) customElements.define('rds-app-frame', RdsAppFrame);

function setPhone() {
  window.matchMedia = (query) => ({
    matches: query.includes('max-width: 41.99rem'),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });
}

function mount(attrs = {}, { back = true, switcher = true } = {}) {
  const el = document.createElement('rds-app-frame');
  el.setAttribute('app-name', 'Example');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  if (switcher) el.switcher = { apps: [{ id: 'one', label: 'Example one', href: '#one' }], currentId: 'one' };
  if (back) el.back = { href: '#home', label: 'Example back' };
  return el;
}

describe('phone header: switcher with back (J1)', () => {
  afterEach(() => document.body.replaceChildren());

  it('keeps the switcher before the back control on phone by default', () => {
    setPhone();
    const el = mount();
    const sw = el.querySelector('.rds-app-shell__switch');
    const back = el.querySelector('.rds-app-shell__back');
    expect(sw).not.toBeNull();
    expect(back).not.toBeNull();
    expect(sw.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('hides the switcher with phone-switcher-with-back="off"', () => {
    setPhone();
    const el = mount({ 'phone-switcher-with-back': 'off' });
    expect(el.querySelector('.rds-app-shell__switch')).toBeNull();
    expect(el.querySelector('.rds-app-shell__back')).not.toBeNull();
  });
});

describe('phone header: title in the bar (J2)', () => {
  afterEach(() => document.body.replaceChildren());

  it('the bar title is rendered in the header (centred by CSS on the bar, not by its slots)', () => {
    setPhone();
    const el = mount({ 'page-title': 'Example page' }, { back: true, switcher: true });
    expect(el.classList.contains('rds-app-shell--title-in-bar')).toBe(true);
    expect(el.querySelector('header .rds-app-shell__title')?.textContent).toBe('Example page');
  });
});
