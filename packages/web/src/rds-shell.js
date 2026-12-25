// @reika-ds/web app shell: custom elements that render the DOM and classes of the REIKA AppShell (v0.4 React)
// for plain HTML pages. Light DOM (no shadow DOM), so @reika-ds/styles dist/reika-ds.min.css styles them.
// Elements: <rds-app-frame> (header, side nav, phone tabs, content), <rds-side-nav>, <rds-bottom-nav>.
// Aliases: <rk-app-frame>, <rk-side-nav>, <rk-bottom-nav>.
// Self-contained ES module: no imports, no network. Built unchanged as dist/rds-shell.js.
// Phone (below 42rem) and desktop (66rem and up) are read with matchMedia only where JS must pick markup
// (switch vs back, tab bar state, default rail). The side nav / bottom tabs switch in CSS.

const MAX_TABS = 4;
const THEMES = ['white', 'g10', 'g90', 'g100'];
// Frame theme names: light = g10, dark = g100, system (default) follows prefers-color-scheme.
const FRAME_THEME_ALIASES = { light: 'g10', dark: 'g100' };
const DARK_QUERY = '(prefers-color-scheme: dark)';
const PHONE_QUERY = '(max-width: 41.99rem)';
const DESKTOP_QUERY = '(min-width: 66rem)';

const LABELS = {
  mainNav: 'Main navigation',
  switchApp: 'Switch app',
  apps: 'Apps',
  back: 'Back',
  collapse: 'Collapse navigation',
  expand: 'Expand navigation',
  more: 'More',
  dot: 'Has updates',
  close: 'Close',
  badgeOpen: 'Open',
  badgeAdmin: 'Admin',
  badgeBeta: 'Beta',
};

// Carbon shapes on the 32 grid, copied from @carbon/icons (Apache-2.0).
const ICONS = {
  'arrow-left': '<path d="M14 26 15.41 24.59 7.83 17 28 17 28 15 7.83 15 15.41 7.41 14 6 4 16 14 26z"/>',
  'chevron-left': '<path d="M10 16 20 6 21.4 7.4 12.8 16 21.4 24.6 20 26z"/>',
  'chevron-right': '<path d="M22 16 12 26 10.6 24.6 19.2 16 10.6 7.4 12 6z"/>',
  'overflow-menu-horizontal': '<circle cx="8" cy="16" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="24" cy="16" r="2"/>',
  switcher:
    '<path d="M14 4H18V8H14z"/><path d="M4 4H8V8H4z"/><path d="M24 4H28V8H24z"/><path d="M14 14H18V18H14z"/><path d="M4 14H8V18H4z"/><path d="M24 14H28V18H24z"/><path d="M14 24H18V28H14z"/><path d="M4 24H8V28H4z"/><path d="M24 24H28V28H24z"/>',
  close:
    '<path d="M17.4141 16 24 9.4141 22.5859 8 16 14.5859 9.4143 8 8 9.4141 14.5859 16 8 22.5859 9.4143 24 16 17.4141 22.5859 24 24 22.5859 17.4141 16z"/>',
  launch:
    '<path d="M26,28H6a2.0027,2.0027,0,0,1-2-2V6A2.0027,2.0027,0,0,1,6,4H16V6H6V26H26V16h2V26A2.0027,2.0027,0,0,1,26,28Z"/><path d="M20 2 20 4 26.586 4 18 12.586 19.414 14 28 5.414 28 12 30 12 30 2 20 2z"/>',
  login:
    '<path d="M26,30H14a2,2,0,0,1-2-2V25h2v3H26V4H14V7H12V4a2,2,0,0,1,2-2H26a2,2,0,0,1,2,2V28A2,2,0,0,1,26,30Z"/><path d="M14.59 20.59 18.17 17 4 17 4 15 18.17 15 14.59 11.41 16 10 22 16 16 22 14.59 20.59z"/>',
};

const BADGE_TYPE = { open: 'blue', admin: 'purple', beta: 'teal' };

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
let uid = 0;

function esc(value) {
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"']/g, (c) => ESC[c]);
}

// Links: javascript: URLs become '#'. Hosts pass their own routes.
function href(value) {
  const v = value === null || value === undefined ? '#' : String(value);
  return /^\s*javascript:/i.test(v) ? '#' : esc(v);
}

function svgIcon(name, size, cls) {
  const body = ICONS[name];
  if (!body) return '';
  const klass = cls ? ` class="${cls}"` : '';
  return `<svg${klass} width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="currentColor">${body}</svg>`;
}

// A nav item icon: a name from ICONS, or SVG markup from the host (trusted; starts with "<svg").
function iconOf(icon, size, cls) {
  if (!icon) return '';
  if (typeof icon === 'string' && icon.trim().startsWith('<svg')) return icon;
  return svgIcon(icon, size, cls);
}

function tag(text, type) {
  return `<span class="cds--tag cds--tag--${type} cds--tag--sm">${esc(text)}</span>`;
}

function badgeOf(item) {
  return item.badge !== undefined && item.badge !== null && Number(item.badge) !== 0 ? tag(item.badge, 'red') : '';
}

function dotOf(item, L) {
  return item.dot ? `<span class="rds-app-shell__dot" aria-hidden="true"></span><span class="rds-app-shell__sr">${esc(L.dot)}</span>` : '';
}

// Icon with the badge and dot anchored to its top-end corner (phone tabs).
function iconWrap(item, size, L) {
  const b = badgeOf(item);
  return `<span class="rds-app-shell__icon-wrap">${iconOf(item.icon, size)}${b ? `<span class="rds-app-shell__icon-badge">${b}</span>` : ''}${dotOf(item, L)}</span>`;
}

// Same markup as the React SideNavLink: li.cds--side-nav__item > a.cds--side-nav__link > [icon] + span.cds--side-nav__link-text.
function sideItem(item, current, L) {
  const svg = iconOf(item.icon, 16);
  const icon = svg
    ? `<div class="cds--side-nav__icon cds--side-nav__icon--small"><span class="rds-app-shell__icon-wrap">${svg}${dotOf(item, L)}</span></div>`
    : '';
  const b = badgeOf(item);
  const text = `${esc(item.label)}${b ? `<span class="rds-app-shell__side-badge">${b}</span>` : ''}${svg ? '' : dotOf(item, L)}`;
  const cls = `cds--side-nav__link rds-app-shell__side-link${current ? ' cds--side-nav__link--current' : ''}`;
  return (
    `<li class="cds--side-nav__item"><a class="${cls}" href="${href(item.href)}" title="${esc(item.label)}"${current ? ' aria-current="page"' : ''}>` +
    `${icon}<span class="cds--side-nav__link-text">${text}</span></a></li>`
  );
}

// Side nav inner markup: groups (labelled heading or divider), then the pinned collapse row.
function sideInner(groups, current, expanded, collapsible, L) {
  let out = '<ul class="cds--side-nav__items">';
  groups.forEach((group, index) => {
    if (group.label) out += `<li role="presentation" class="rds-app-shell__group-title">${esc(group.label)}</li>`;
    else if (index > 0) out += '<li class="cds--side-nav__divider" role="separator"></li>';
    for (const item of group.items || []) out += sideItem(item, item.id === current, L);
  });
  out += '</ul>';
  if (collapsible) {
    const label = expanded ? L.collapse : L.expand;
    out +=
      '<div class="rds-app-shell__sidenav-footer">' +
      `<button type="button" class="rds-app-shell__sidenav-toggle" aria-label="${esc(label)}" aria-expanded="${expanded}" data-rds-toggle>` +
      svgIcon(expanded ? 'chevron-left' : 'chevron-right', 16) +
      (expanded ? `<span class="rds-app-shell__sidenav-toggle-text">${esc(L.collapse)}</span>` : '') +
      '</button></div>';
  }
  return out;
}

function tabLink(item, current, L) {
  const cls = `rds-app-shell__tab${current ? ' rds-app-shell__tab--current' : ''}`;
  return (
    `<a class="${cls}" href="${href(item.href)}"${current ? ' aria-current="page"' : ''} title="${esc(item.label)}">` +
    `${iconWrap(item, 20, L)}<span class="rds-app-shell__tab-label">${esc(item.label)}</span></a>`
  );
}

// Phone tab list: at most four tabs, then the More tab (its label falls back to labels.more).
function tabList(tabs, more, moreActive, current, L) {
  const items = tabs.slice(0, MAX_TABS).map((t) => tabLink(t, t.id === current, L));
  if (more) {
    items.push(tabLink({ ...more, label: more.label ?? L.more, icon: more.icon ?? 'overflow-menu-horizontal' }, Boolean(moreActive), L));
  }
  return `<ul class="rds-app-shell__tabs">${items.map((h) => `<li class="rds-app-shell__tab-item">${h}</li>`).join('')}</ul>`;
}

function backControl(back, L) {
  const label = back.label ?? L.back;
  const icon = svgIcon('arrow-left', 20);
  if (back.href !== undefined) {
    return `<a href="${href(back.href)}" class="rds-app-shell__back" aria-label="${esc(label)}" title="${esc(label)}">${icon}</a>`;
  }
  return `<button type="button" class="rds-app-shell__back" aria-label="${esc(label)}" title="${esc(label)}" data-rds-back>${icon}</button>`;
}

function badgeLabel(badge, L) {
  if (badge === 'open') return L.badgeOpen;
  if (badge === 'admin') return L.badgeAdmin;
  if (badge === 'beta') return L.badgeBeta;
  return String(badge);
}

// Switcher tile: the app's icon, or its first letter when it has none (same tile for every row).
function switcherTile(icon, name) {
  if (icon) return `<span class="rds-app-shell__switcher-icon" aria-hidden="true">${iconOf(icon, 20)}</span>`;
  const initial = String(name || '').trim().charAt(0).toUpperCase();
  return `<span class="rds-app-shell__switcher-icon rds-app-shell__switcher-tile" aria-hidden="true">${esc(initial)}</span>`;
}

function switcherRow({ icon, name, sub, end, href: target, attrs }) {
  return (
    `<a class="rds-app-shell__switcher-row" href="${href(target)}"${attrs}>` +
    switcherTile(icon, name) +
    `<span class="rds-app-shell__switcher-text"><span class="rds-app-shell__switcher-name">${esc(name)}</span>` +
    (sub ? `<span class="rds-app-shell__switcher-sub">${esc(sub)}</span>` : '') +
    `</span><span class="rds-app-shell__switcher-end">${end}</span></a>`
  );
}

function switcherMarkup(switcher, L, id) {
  const chevron = svgIcon('chevron-right', 16);
  const rows = (switcher.apps || []).map((app) => {
    const current = app.id === switcher.currentId;
    let end = chevron;
    if (app.badge !== undefined && app.badge !== null) {
      const type = BADGE_TYPE[app.badge] || 'gray';
      end = `<span class="cds--tag cds--tag--${type} cds--tag--sm">${esc(badgeLabel(app.badge, L))}</span>`;
    } else if (app.external) {
      end = svgIcon('launch', 16);
    }
    const attrs = app.external
      ? ' target="_blank" rel="noopener noreferrer"'
      : current
        ? ' aria-current="page"'
        : '';
    return `<li>${switcherRow({ icon: app.icon ?? null, name: app.label, sub: app.subtitle, end, href: app.href, attrs })}</li>`;
  });
  let signIn = '';
  if (switcher.signIn) {
    signIn = `<div class="rds-app-shell__switcher-signin">${switcherRow({
      icon: 'login',
      name: switcher.signIn.label,
      sub: null,
      end: chevron,
      href: switcher.signIn.href,
      attrs: '',
    })}</div>`;
  }
  return (
    `<div class="cds--modal-container cds--modal-container--sm" role="dialog" aria-modal="true" aria-labelledby="${id}">` +
    `<div class="cds--modal-header"><h2 class="cds--modal-header__heading" id="${id}">${esc(L.apps)}</h2>` +
    `<button type="button" class="cds--modal-close" aria-label="${esc(L.close)}" title="${esc(L.close)}" data-rds-close>${svgIcon('close', 20)}</button></div>` +
    `<div class="cds--modal-content"><ul class="rds-app-shell__switcher-list">${rows.join('')}</ul>${signIn}</div></div>`
  );
}

function normalizeGroups(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  if (items.every((i) => i && Array.isArray(i.items))) return items;
  return [{ id: 'default', items }];
}

function mediaQuery(query) {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;
}

function listen(mq, fn) {
  if (!mq) return;
  if (mq.addEventListener) mq.addEventListener('change', fn);
  else if (mq.addListener) mq.addListener(fn);
}

function unlisten(mq, fn) {
  if (!mq) return;
  if (mq.removeEventListener) mq.removeEventListener('change', fn);
  else if (mq.removeListener) mq.removeListener(fn);
}

// The rail / expanded choice: stored under persist-key (guarded: a blocked store only loses the choice).
function readPref(key) {
  if (!key) return null;
  try {
    const v = window.localStorage.getItem(key);
    return v === 'expanded' || v === 'rail' ? v : null;
  } catch {
    return null;
  }
}

function writePref(key, value) {
  if (!key) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private window or blocked storage: the choice lasts for this page view */
  }
}

// Busy keys for the silent update: a form marks itself busy (rdsMarkBusy) so a reload never lands in it.
const busyKeys = new Set();
if (typeof window !== 'undefined') {
  window.rdsMarkBusy = (key) => busyKeys.add(String(key));
  window.rdsClearBusy = (key) => busyKeys.delete(String(key));
}

const SILENT_IDLE_MS = 60000;
const SILENT_HIDDEN_MS = 300000;
const SILENT_INPUT = ['pointerdown', 'keydown', 'touchstart'];

// Silent service-worker update (rds-app-frame silent-update, on by default): a waiting worker is activated with
// SKIP_WAITING and the page reloads only at a safe moment: a route change (rds-navigate), the tab visible again
// after 5 min hidden, or 60 s without input. Never while a busy key is set. No-op without service workers.
function silentUpdater() {
  const container = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  let waiting = null;
  let reloading = false;
  let hiddenAt = null;
  let idleTimer = 0;
  let cleanups = [];

  const attempt = () => {
    if (!waiting || reloading || busyKeys.size > 0) return;
    reloading = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };
  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = waiting ? setTimeout(attempt, SILENT_IDLE_MS) : 0;
  };
  const onInstalled = (worker) => {
    waiting = worker;
    armIdle();
  };
  const watch = (registration) => {
    if (registration.waiting && container.controller) onInstalled(registration.waiting);
    const onUpdateFound = () => {
      const installing = registration.installing;
      if (!installing) return;
      const onState = () => {
        if (installing.state === 'installed' && container.controller) onInstalled(registration.waiting ?? installing);
      };
      installing.addEventListener('statechange', onState);
      cleanups.push(() => installing.removeEventListener('statechange', onState));
    };
    registration.addEventListener('updatefound', onUpdateFound);
    cleanups.push(() => registration.removeEventListener('updatefound', onUpdateFound));
  };

  return {
    start() {
      if (!container) return;
      const onController = () => {
        if (reloading) window.location.reload();
      };
      container.addEventListener('controllerchange', onController);
      cleanups.push(() => container.removeEventListener('controllerchange', onController));
      const onInput = () => {
        if (waiting) armIdle();
      };
      for (const type of SILENT_INPUT) {
        window.addEventListener(type, onInput, { passive: true });
        cleanups.push(() => window.removeEventListener(type, onInput));
      }
      const onVisibility = () => {
        if (document.visibilityState === 'hidden') {
          hiddenAt = Date.now();
          return;
        }
        if (hiddenAt !== null && Date.now() - hiddenAt >= SILENT_HIDDEN_MS) attempt();
        hiddenAt = null;
      };
      document.addEventListener('visibilitychange', onVisibility);
      cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));
      Promise.resolve(container.getRegistration?.()).then((registration) => {
        if (registration && cleanups) watch(registration);
      });
    },
    notify() {
      attempt();
    },
    stop() {
      clearTimeout(idleTimer);
      for (const fn of cleanups) fn();
      cleanups = null;
      waiting = null;
    },
  };
}

class RdsBase extends HTMLElement {
  static get observedAttributes() {
    return ['theme', 'current', 'persist-key', 'no-collapse', 'app-name', 'page-title', 'task-mode'];
  }

  constructor() {
    super();
    this._connected = false;
    this._pref = null;
    this._phone = false;
    this._desktop = true;
    this._labelOverride = {};
    this._mqPhone = null;
    this._mqDesk = null;
    this._onMedia = () => {
      this._sync();
      this._render();
    };
  }

  connectedCallback() {
    this._connected = true;
    if (!this.style.display) this.style.display = 'block';
    this._pref = readPref(this.getAttribute('persist-key'));
    this._mqPhone = mediaQuery(PHONE_QUERY);
    this._mqDesk = mediaQuery(DESKTOP_QUERY);
    listen(this._mqPhone, this._onMedia);
    listen(this._mqDesk, this._onMedia);
    this._sync();
    this._render();
  }

  disconnectedCallback() {
    this._connected = false;
    unlisten(this._mqPhone, this._onMedia);
    unlisten(this._mqDesk, this._onMedia);
  }

  attributeChangedCallback() {
    if (this._connected) this._render();
  }

  get labels() {
    return this._labelOverride;
  }

  set labels(value) {
    this._labelOverride = value || {};
    this._update();
  }

  _update() {
    if (this._connected) this._render();
  }

  _sync() {
    this._phone = this._mqPhone ? this._mqPhone.matches : false;
    this._desktop = this._mqDesk ? this._mqDesk.matches : true;
  }

  _L() {
    return { ...LABELS, ...this._labelOverride };
  }

  // Expanded unless the user chose a rail. Not collapsible: expanded from desktop, rail below.
  _isExpanded() {
    if (this.hasAttribute('no-collapse')) return this._desktop;
    return (this._pref ?? (this._desktop ? 'expanded' : 'rail')) === 'expanded';
  }

  _toggle() {
    const next = this._isExpanded() ? 'rail' : 'expanded';
    writePref(this.getAttribute('persist-key'), next);
    this._pref = next;
    this._render();
  }

  // Theme class of the element (cds--white, g10, g90 or g100). Default: the element's own default, or none.
  _applyTheme(fallback) {
    for (const c of [...this.classList]) if (c.startsWith('cds--')) this.classList.remove(c);
    const theme = this._themeValue(fallback);
    if (theme) this.classList.add(`cds--${theme}`);
  }

  _themeValue(fallback) {
    const t = this.getAttribute('theme');
    return THEMES.includes(t) ? t : fallback;
  }

  // Link clicks: with intercept-links, same-origin links dispatch rds-navigate {href} and the host routes.
  _onClick(e) {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const toggle = t.closest('[data-rds-toggle]');
    if (toggle && this.contains(toggle)) {
      e.preventDefault();
      this._toggle();
      return;
    }
    const back = t.closest('[data-rds-back]');
    if (back && this.contains(back)) {
      if (this._back && this._back.onClick) {
        e.preventDefault();
        this._back.onClick();
      }
      return;
    }
    const a = t.closest('a[href]');
    if (!a || !this.contains(a)) return;
    this._onLink(a);
    if (!this.hasAttribute('intercept-links')) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download') || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (new URL(a.href, window.location.href).origin !== window.location.origin) return;
    e.preventDefault();
    this.dispatchEvent(new CustomEvent('rds-navigate', { bubbles: true, detail: { href: a.getAttribute('href') } }));
  }

  _onLink() {}
}

// Header, side nav (42rem and up), phone bottom tabs, and the content area (light DOM children).
export class RdsAppFrame extends RdsBase {
  constructor() {
    super();
    this._nav = { groups: [], tabs: [], more: undefined, moreActive: false };
    this._switcher = null;
    this._back = null;
    this._appIcon = null;
    this._open = false;
    this._modal = null;
    this._modalId = `rds-switcher-${++uid}`;
    this._built = false;
    this._els = null;
    this._silent = null;
    this._darkMq = null;
    this._onScheme = () => this._render();
    this.addEventListener('click', (e) => this._onClick(e));
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this._open) this._closeSwitcher();
    });
    // Own route changes: rds-navigate is a route change for the silent update.
    this.addEventListener('rds-navigate', () => this._silent?.notify());
  }

  connectedCallback() {
    this._darkMq = mediaQuery(DARK_QUERY);
    listen(this._darkMq, this._onScheme);
    super.connectedCallback();
    if (this.getAttribute('silent-update') !== 'off' && !this._silent) {
      this._silent = silentUpdater();
      this._silent.start();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    unlisten(this._darkMq, this._onScheme);
    this._darkMq = null;
    this._silent?.stop();
    this._silent = null;
  }

  // theme: light (g10), dark (g100), system (default: g10 or g100 by prefers-color-scheme), or a Carbon theme name.
  _themeValue() {
    const t = this.getAttribute('theme');
    if (FRAME_THEME_ALIASES[t]) return FRAME_THEME_ALIASES[t];
    if (THEMES.includes(t)) return t;
    return this._darkMq && this._darkMq.matches ? 'g100' : 'g10';
  }

  // Footer slot: children with slot="footer" sit above the collapse row in the side nav (account, sign-out rows).
  // Moved in once at build and re-inserted after each render, because the side nav markup is rebuilt.
  get nav() {
    return this._nav;
  }


  set nav(value) {
    this._nav = value || { groups: [] };
    this._update();
  }

  get switcher() {
    return this._switcher;
  }

  set switcher(value) {
    this._switcher = value || null;
    if (!this._switcher) this._open = false;
    this._update();
  }

  get back() {
    return this._back;
  }

  set back(value) {
    this._back = value || null;
    this._update();
  }

  get appIcon() {
    return this._appIcon;
  }

  set appIcon(value) {
    this._appIcon = value || null;
    this._update();
  }

  // Children with slot="header-end" move to the header's right side; every other child is the page content.
  // Header inside a g100 theme scope (React: <Theme theme="g100"><Header/></Theme>); side nav, tabs and content follow it.
  _build() {
    const themeScope = document.createElement('div');
    themeScope.className = 'cds--g100 cds--layer-one';
    const header = document.createElement('header');
    header.className = 'cds--header rds-app-shell__header';
    const headerEnd = document.createElement('div');
    headerEnd.className = 'cds--header__global rds-app-shell__header-end';
    const side = document.createElement('nav');
    side.className = 'cds--side-nav__navigation rds-app-shell__sidenav';
    const sideFooter = document.createElement('div');
    sideFooter.className = 'rds-app-shell__side-footer';
    const bar = document.createElement('nav');
    bar.className = 'rds-app-shell__tabbar';
    const main = document.createElement('main');
    main.className = 'rds-app-shell__main';
    for (const node of Array.from(this.childNodes)) {
      // The no-JS fallback nav is a direct child <nav> without a slot; the navs this element draws replace it. A nav
      // inside the page content is not touched.
      if (node.nodeType === 1 && node.tagName === 'NAV' && !node.hasAttribute('slot')) continue;
      if (node.nodeType === 1 && node.getAttribute('slot') === 'header-end') headerEnd.append(node);
      else if (node.nodeType === 1 && node.getAttribute('slot') === 'footer') sideFooter.append(node);
      else main.append(node);
    }
    themeScope.append(header);
    this.replaceChildren(themeScope, side, bar, main);
    this._els = { header, headerEnd, side, bar, main, sideFooter };
    this._built = true;
  }

  _render() {
    if (!this._connected) return;
    if (!this._built) this._build();
    const { header, headerEnd, side, bar, main } = this._els;
    const L = this._L();
    const nav = this._nav || {};
    const tabs = nav.tabs || [];
    const more = nav.more ? { ...nav.more } : null;
    const tabCount = Math.min(tabs.length, MAX_TABS) + (more ? 1 : 0);
    const taskMode = this.hasAttribute('task-mode');
    const barVisible = !taskMode && tabCount >= 2;
    const phone = this._phone;
    const back = this._back;
    // Phone with a back control: the switcher stays first, then back (phone-switcher-with-back="off" hides it).
    const showSwitch = Boolean(this._switcher) && (!(phone && back) || this.getAttribute('phone-switcher-with-back') !== 'off');
    const showBack = Boolean(back) && (phone || !back.phoneOnly);
    const expanded = this._isExpanded();
    const current = this.getAttribute('current') || '';

    this.classList.add('rds-app-shell');
    this._applyTheme(null);
    this.classList.add('cds--layer-one');
    this.classList.toggle('rds-app-shell--tabs', phone && barVisible);

    const pageTitle = this.getAttribute('page-title');
    let headHtml = '';
    if (showSwitch) {
      headHtml +=
        `<button type="button" class="rds-app-shell__switch" aria-label="${esc(L.switchApp)}" aria-haspopup="dialog" ` +
        `aria-expanded="${this._open}" title="${esc(L.switchApp)}" data-rds-switch>${svgIcon('switcher', 20)}</button>`;
    }
    if (showBack) headHtml += backControl(back, L);
    if (this._appIcon) headHtml += iconOf(this._appIcon, 20, 'rds-app-shell__app-icon');
    headHtml += `<span class="rds-app-shell__name">${esc(this.getAttribute('app-name') || '')}</span>`;
    // Title in the bar on phone only: tablet and desktop show the page's own heading (React AppShell).
    if (pageTitle && phone) headHtml += `<span class="rds-app-shell__title">${esc(pageTitle)}</span>`;
    // The bar shows the title on phone: an in-page [data-rds-page-title] heading is hidden there (CSS).
    this.classList.toggle('rds-app-shell--title-in-bar', Boolean(pageTitle && phone));
    header.setAttribute('aria-label', this.getAttribute('app-name') || '');
    header.innerHTML = headHtml;
    header.append(headerEnd);

    side.className = `cds--side-nav cds--side-nav__navigation rds-app-shell__sidenav${expanded ? ' cds--side-nav--expanded' : ' rds-app-shell__sidenav--rail'}`;
    side.setAttribute('aria-label', L.mainNav);
    side.innerHTML = sideInner(normalizeGroups(nav.groups), current, expanded, !this.hasAttribute('no-collapse'), L);
    if (this._els.sideFooter.childNodes.length > 0) {
      side.insertBefore(this._els.sideFooter, side.querySelector('.rds-app-shell__sidenav-footer'));
    }

    bar.setAttribute('aria-label', L.mainNav);
    bar.hidden = !barVisible;
    bar.innerHTML = barVisible ? tabList(tabs, more, nav.moreActive, current, L) : '';

    main.classList.toggle('rds-app-shell__main--rail', !expanded);
    this._syncModal(L);
  }

  _syncModal(L) {
    if (this._modal) this._modal.remove();
    this._modal = null;
    if (!this._open || !this._switcher) return;
    const modal = document.createElement('div');
    modal.className = 'cds--modal is-visible cds--modal--sm rds-app-shell__switcher-modal';
    modal.setAttribute('role', 'presentation');
    modal.innerHTML = switcherMarkup(this._switcher, L, this._modalId);
    this.append(modal);
    this._modal = modal;
  }

  _openSwitcher() {
    this._open = true;
    this._render();
    const close = this._modal && this._modal.querySelector('[data-rds-close]');
    if (close) close.focus();
  }

  _closeSwitcher() {
    if (!this._open) return;
    this._open = false;
    this._render();
    const sw = this._els && this._els.header.querySelector('.rds-app-shell__switch');
    if (sw) sw.focus();
  }

  _onClick(e) {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (this._modal && t === this._modal) {
      this._closeSwitcher();
      return;
    }
    if (t.closest('[data-rds-switch]') && this._els && this._els.header.contains(t)) {
      e.preventDefault();
      this._openSwitcher();
      return;
    }
    if (t.closest('[data-rds-close]') && this._modal && this._modal.contains(t)) {
      e.preventDefault();
      this._closeSwitcher();
      return;
    }
    super._onClick(e);
  }

  // A link inside the switcher closes it (no focus restore: the host navigates).
  _onLink(a) {
    if (this._modal && this._modal.contains(a) && this._open) {
      this._open = false;
      this._render();
    }
  }
}

// Side nav alone (42rem and up): items = groups [{id,label,items}] or a flat item list.
export class RdsSideNav extends RdsBase {
  constructor() {
    super();
    this._items = [];
    this.addEventListener('click', (e) => this._onClick(e));
  }

  get items() {
    return this._items;
  }

  set items(value) {
    this._items = normalizeGroups(value);
    this._update();
  }

  _render() {
    if (!this._connected) return;
    this._applyTheme(null);
    const expanded = this._isExpanded();
    const L = this._L();
    const cls = `cds--side-nav rds-app-shell__sidenav${expanded ? ' cds--side-nav--expanded' : ' rds-app-shell__sidenav--rail'}`;
    const inner = sideInner(this._items, this.getAttribute('current') || '', expanded, !this.hasAttribute('no-collapse'), L);
    this.innerHTML = `<nav class="${cls}" aria-label="${esc(L.mainNav)}">${inner}</nav>`;
  }
}

// Phone bottom tabs alone (below 42rem): items = up to four tabs; more = the fifth slot.
export class RdsBottomNav extends RdsBase {
  constructor() {
    super();
    this._items = [];
    this._more = null;
    this._moreActive = false;
    this.addEventListener('click', (e) => this._onClick(e));
  }

  get items() {
    return this._items;
  }

  set items(value) {
    this._items = Array.isArray(value) ? value : [];
    this._update();
  }

  get more() {
    return this._more;
  }

  set more(value) {
    this._more = value || null;
    this._update();
  }

  get moreActive() {
    return this._moreActive;
  }

  set moreActive(value) {
    this._moreActive = Boolean(value);
    this._update();
  }

  _render() {
    if (!this._connected) return;
    this._applyTheme(null);
    const L = this._L();
    const current = this.getAttribute('current') || '';
    this.innerHTML =
      `<nav class="rds-app-shell__tabbar" aria-label="${esc(L.mainNav)}">` +
      `${tabList(this._items, this._more, this._moreActive, current, L)}</nav>`;
  }
}

const DEFINITIONS = [
  ['rds-app-frame', RdsAppFrame],
  ['rds-side-nav', RdsSideNav],
  ['rds-bottom-nav', RdsBottomNav],
];

if (typeof customElements !== 'undefined') {
  for (const [name, ctor] of DEFINITIONS) {
    if (!customElements.get(name)) customElements.define(name, ctor);
  }
  // Aliases for REIKA apps: the same classes under the rk- prefix.
  const ALIASES = [
    ['rk-app-frame', RdsAppFrame],
    ['rk-side-nav', RdsSideNav],
    ['rk-bottom-nav', RdsBottomNav],
  ];
  for (const [name, base] of ALIASES) {
    if (!customElements.get(name)) customElements.define(name, class extends base {});
  }
}
