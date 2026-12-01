// REIKA DS web helpers: plain-JS functions that return HTML strings for apps without React (server-rendered pages,
// build-free PWAs). One component per pattern; variants and show options instead of copies (conv §36).
// Every text option is escaped; pass markup built by another helper with raw(). Styles: web.css (tokens only).
import { attrs, content, cx, esc, has, icon, isRaw, raw, safeHref } from './html.js';

// ---------------------------------------------------------------------------------------------------------------
// iconButton: 44px square icon button with an accessible name. Used alone, in toolbars and as a row action.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ label: string, icon: string, tone?: 'default'|'primary'|'danger', pressed?: boolean,
 *   expanded?: boolean, controls?: string, haspopup?: 'menu'|'dialog', attrs?: object, cls?: string }} o
 */
export function iconButton(o) {
  if (!o || !o.label) throw new Error('rds: iconButton needs a label (accessible name)');
  const a = {
    type: 'button',
    class: cx('rds-ibtn', { [`rds-ibtn--${o.tone}`]: o.tone && o.tone !== 'default' }, o.cls),
    'aria-label': o.label,
    title: o.label,
    'aria-pressed': o.pressed === undefined ? undefined : String(Boolean(o.pressed)),
    'aria-haspopup': o.haspopup,
    'aria-expanded': o.haspopup ? String(Boolean(o.expanded)) : undefined,
    'aria-controls': o.controls,
    ...(o.attrs || {}),
  };
  return `<button${attrs(a)}>${icon(o.icon)}</button>`;
}

// ---------------------------------------------------------------------------------------------------------------
// tag: short label. Tones carry meaning with a border and a dot, never colour alone (text stays primary).
// ---------------------------------------------------------------------------------------------------------------
const TONES = ['gray', 'info', 'success', 'warning', 'error', 'accent'];
/**
 * @param {string|object} text
 * @param {{ tone?: string, size?: 'sm'|'md', as?: 'span'|'button', pressed?: boolean, attrs?: object }} [o]
 */
export function tag(text, o = {}) {
  const tone = TONES.includes(o.tone) ? o.tone : 'gray';
  const size = o.size === 'sm' ? 'sm' : 'md';
  const cls = cx('rds-tag', `rds-tag--${tone}`, `rds-tag--${size}`);
  if (o.as === 'button') {
    const a = { type: 'button', class: cx(cls, 'rds-tag--button'), 'aria-pressed': o.pressed === undefined ? undefined : String(Boolean(o.pressed)), ...(o.attrs || {}) };
    return `<button${attrs(a)}>${content(text)}</button>`;
  }
  return `<span${attrs({ class: cls, ...(o.attrs || {}) })}>${content(text)}</span>`;
}

// ---------------------------------------------------------------------------------------------------------------
// listItem: one item in a list. Variants: row | card | compact | tree | table-row.
// One link per item (the whole item) plus at most one trailing action; never nested interactive elements.
// ---------------------------------------------------------------------------------------------------------------
const VARIANTS = ['row', 'card', 'compact', 'tree', 'table-row', 'ghost'];
/** Attributes for an element that also has a class: an object goes through attrs(); a string is raw, caller-trusted markup. */
function tagAttrs(base, extra) {
  if (typeof extra === 'string') return `${attrs(base)} ${extra.trim()}`.trimEnd();
  return attrs({ ...base, ...(extra || {}) });
}

/**
 * @param {{ title: string|object, href?: string, meta?: any, leading?: object, badges?: any, trailing?: any,
 *   action?: object|null, variant?: string, depth?: number, muted?: boolean, current?: boolean,
 *   show?: { leading?: boolean, meta?: boolean, badges?: boolean, trailing?: boolean, chevron?: boolean },
 *   cells?: any[], attrs?: object|string, linkAttrs?: object, chevron?: boolean, density?: 'dense',
 *   tone?: 'danger' }} o
 *  action: an iconButton() options object (rendered as a sibling of the link) or raw() markup.
 *  attrs: an object (escaped) or a string (raw markup, trusted by the caller, e.g. 'data-rvx aria-expanded="false"').
 *  chevron: true shows the chevron even without href (a row that opens a sheet or menu).
 *  density: 'dense' tightens the padding. tone: 'danger' colours the title. variant 'ghost': accent text, no divider.
 */
export function listItem(o) {
  const variant = VARIANTS.includes(o.variant) ? o.variant : 'row';
  const show = { leading: true, meta: true, badges: true, trailing: true, chevron: undefined, ...(o.show || {}) };
  const action = o.action ? (isRaw(o.action) ? content(o.action) : iconButton({ ...o.action, cls: cx('rds-item__action', o.action.cls) })) : '';
  const chevron = o.chevron === true
    ? show.chevron !== false
    : show.chevron === undefined ? Boolean(o.href) && !action : show.chevron && Boolean(o.href);
  const depth = Math.max(0, Math.min(12, Number(o.depth) || 0));
  const cls = cx('rds-item', `rds-item--${variant}`, {
    'rds-item--muted': o.muted,
    'rds-item--action': action,
    'rds-item--dense': o.density === 'dense',
    'rds-item--danger': o.tone === 'danger',
    [`rds-item--d${depth}`]: variant === 'tree',
  });

  if (variant === 'table-row') {
    const cells = (o.cells || []).map((c) => `<td class="rds-item__cell">${content(c)}</td>`).join('');
    const title = o.href ? `<a${attrs({ class: 'rds-item__hit', href: safeHref(o.href), ...(o.linkAttrs || {}) })}>${content(o.title)}</a>` : content(o.title);
    return `<tr${tagAttrs({ class: cls }, o.attrs)}><th scope="row" class="rds-item__cell rds-item__cell--title">${title}</th>${cells}${action ? `<td class="rds-item__cell rds-item__cell--action">${action}</td>` : ''}</tr>`;
  }

  const body = [
    show.leading && has(o.leading) ? `<span class="rds-item__leading">${content(o.leading)}</span>` : '',
    `<span class="rds-item__main"><span class="rds-item__title">${content(o.title)}${show.badges && has(o.badges) ? ` <span class="rds-item__badges">${content(o.badges)}</span>` : ''}</span>`,
    show.meta && has(o.meta) ? `<span class="rds-item__meta">${content(o.meta)}</span>` : '',
    '</span>',
    show.trailing && has(o.trailing) ? `<span class="rds-item__trailing">${content(o.trailing)}</span>` : '',
    chevron ? icon('chevron-right', 'rds-item__chevron') : '',
  ].join('');
  // as: 'button' is an action row (form or summary, e.g. Sign out): a real button, same visuals, keyboard and focus.
  const hit = o.as === 'button'
    ? `<button${attrs({ type: 'button', class: 'rds-item__hit rds-item__hit--button', ...(o.linkAttrs || {}) })}>${body}</button>`
    : o.href
      ? `<a${attrs({ class: 'rds-item__hit', href: safeHref(o.href), 'aria-current': o.current ? 'page' : undefined, ...(o.linkAttrs || {}) })}>${body}</a>`
      : `<div class="rds-item__hit rds-item__hit--static">${body}</div>`;
  return `<li${tagAttrs({ class: cls }, o.attrs)}>${hit}${action}</li>`;
}

/** List wrapper for listItem(): <ul> for row/card/compact/tree, <table> for table-row (with optional head). */
export function list(items, o = {}) {
  const variant = VARIANTS.includes(o.variant) ? o.variant : 'row';
  const html = items.map((i) => (typeof i === 'string' ? i : listItem({ variant, ...i }))).join('');
  if (variant === 'table-row') {
    const head = o.head ? `<thead><tr>${o.head.map((h) => `<th scope="col" class="rds-item__cell">${esc(h)}</th>`).join('')}</tr></thead>` : '';
    return `<table${attrs({ class: 'rds-list rds-list--table-row', 'aria-label': o.label })}>${head}<tbody>${html}</tbody></table>`;
  }
  return `<ul${attrs({ class: cx('rds-list', `rds-list--${variant}`), 'aria-label': o.label })}>${html}</ul>`;
}

// ---------------------------------------------------------------------------------------------------------------
// section: titled block. Variants: card (layer background + border) | plain. Optional count, toolbar slot,
// fold (native <details>, so it works without JS) and footer.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ title: string, body: any, count?: number|string, toolbar?: object, footer?: any,
 *   variant?: 'card'|'plain', level?: 2|3|4, fold?: { open?: boolean }, id?: string, attrs?: object }} o
 */
export function section(o) {
  const level = [2, 3, 4].includes(o.level) ? o.level : 2;
  const variant = o.variant === 'plain' ? 'plain' : 'card';
  const count = has(o.count) ? ` <span class="rds-section__count">${esc(o.count)}</span>` : '';
  const head = `<h${level} class="rds-section__title">${esc(o.title)}${count}</h${level}>`;
  const inner = `${has(o.toolbar) ? `<div class="rds-section__toolbar">${content(o.toolbar)}</div>` : ''}<div class="rds-section__body">${content(o.body)}</div>${has(o.footer) ? `<div class="rds-section__footer">${content(o.footer)}</div>` : ''}`;
  const cls = cx('rds-section', `rds-section--${variant}`, { 'rds-section--fold': o.fold });
  const a = { class: cls, id: o.id, ...(o.attrs || {}) };
  if (o.fold) {
    return `<section${attrs(a)}><details class="rds-section__fold"${o.fold.open ? ' open' : ''}><summary class="rds-section__summary">${head}${icon('chevron-down', 'rds-section__caret')}</summary>${inner}</details></section>`;
  }
  return `<section${attrs(a)}><header class="rds-section__head">${head}</header>${inner}</section>`;
}

// ---------------------------------------------------------------------------------------------------------------
// toolbar: search field plus icon buttons on one line; the search takes the free space.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ search?: { label: string, placeholder?: string, value?: string, name?: string, id?: string },
 *   actions?: Array<object>, sticky?: boolean, count?: string, attrs?: object,
 *   id?: string, filters?: any, filterCount?: number, filterSheetId?: string, chips?: Array<{ label: string, href: string }>,
 *   clear?: { href: string }, labels?: { filter?: string, clear?: string, active?: string, done?: string } }} o
 *  actions: iconButton() option objects or raw() markup.
 *  filters: the inline filter controls (raw markup, each control with its own label). Below 42rem (toolbarController
 *    adds rds-tbar--phone) they move into a sheet behind a Filter button with filterCount as a badge.
 *    filterSheetId: id of that sheet (default '<toolbar id>-filters', or 'rds-tbar-filters' when the toolbar has no id).
 *  chips: active filters, one link each (href removes it); clear: the Clear filters link (shown with chips).
 *  Links work without JS; the sheet needs sheetController and the phone move needs toolbarController.
 */
export function toolbar(o = {}) {
  const s = o.search;
  const L = { filter: 'Filter', clear: 'Clear filters', active: 'Active filters', done: 'Done', ...(o.labels || {}) };
  const search = s
    ? `<label class="rds-tbar__search">${icon('search', 'rds-tbar__search-icon')}<span class="rds-vh">${esc(s.label)}</span><input${attrs({ type: 'search', class: 'rds-tbar__input', name: s.name, id: s.id, value: s.value, placeholder: s.placeholder, autocomplete: 'off' })}></label>`
    : '';
  const hasFilters = has(o.filters);
  const sheetId = o.filterSheetId || (o.attrs && o.attrs.id ? `${o.attrs.id}-filters` : 'rds-tbar-filters');
  const count = o.filterCount > 0 ? `<span class="rds-tbar__badge">${esc(o.filterCount)}</span>` : '';
  const filterBtn = hasFilters
    ? `<button${attrs({ type: 'button', class: 'rds-btn rds-btn--outline rds-tbar__filter', 'data-rds-open': sheetId, 'aria-haspopup': 'dialog' })}>${icon('filter')}<span>${esc(L.filter)}</span>${count}</button>`
    : '';
  const actions = (o.actions || []).map((a) => (isRaw(a) ? content(a) : iconButton(a))).join('');
  const countText = has(o.count) ? `<p class="rds-tbar__count">${esc(o.count)}</p>` : '';
  const chips = (o.chips || []).map((c) => `<a${attrs({ class: 'rds-chip', href: safeHref(c.href) })}>${esc(c.label)}</a>`).join('');
  const chipRow = (o.chips || []).length
    ? `<div class="rds-tbar__chips" role="group" aria-label="${esc(L.active)}">${chips}${o.clear ? `<a${attrs({ class: 'rds-btn rds-btn--ghost rds-tbar__clear', href: safeHref(o.clear.href) })}>${esc(L.clear)}</a>` : ''}</div>`
    : '';
  const filterHome = hasFilters ? `<div class="rds-tbar__home"><div class="rds-tbar__filters">${content(o.filters)}</div></div>` : '';
  const sheetPart = hasFilters
    ? sheet({ id: sheetId, title: L.filter, body: raw(`<div class="rds-tbar__sheet-body"></div>`), actions: raw(button(L.done, { attrs: { 'data-rds-close': true } })), class: 'rds-tbar__sheet' })
    : '';
  return `<div${attrs({ class: cx('rds-tbar', { 'rds-tbar--sticky': o.sticky }), id: o.id, role: 'search', 'data-rds-toolbar': true, ...(o.attrs || {}) })}><div class="rds-tbar__row">${search}${filterBtn}${actions ? `<div class="rds-tbar__actions">${actions}</div>` : ''}</div>${filterHome}${chipRow}${countText}${sheetPart}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------
// menu: pop-up menu markup. The trigger is any iconButton with haspopup:'menu' and controls:<menu id>.
// Behaviour (toggle, Escape, outside click, placement) is in menu-controller.js.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ id: string, label?: string, items: Array<{ label: string, value?: string, href?: string,
 *   tone?: 'default'|'danger', disabled?: boolean, attrs?: object, divider?: boolean }> }} o
 *   attrs: escaped attributes on the row (e.g. data-act). divider: a separator line before the row.
 */
export function menu(o) {
  if (!o.id) throw new Error('rds: menu needs an id (the trigger points at it with aria-controls)');
  const head = has(o.label) ? `<p class="rds-menu__label" aria-hidden="true">${esc(o.label)}</p>` : '';
  return `<div${attrs({ class: 'rds-menu', id: o.id, role: 'menu', 'aria-label': o.label, hidden: true })}>${head}${menuItems(o.items)}</div>`;
}

/** Menu rows for menu() and openMenu(): label escaped, attrs escaped, tone danger, divider = separator before the row. */
export function menuItems(items) {
  return items
    .map((it) => {
      const sep = it.divider ? '<div class="rds-menu__sep" role="separator"></div>' : '';
      const cls = cx('rds-menu__item', { 'rds-menu__item--danger': it.tone === 'danger' });
      const extra = it.attrs || {};
      if (it.href) return `${sep}<a${attrs({ class: cls, role: 'menuitem', href: safeHref(it.href), tabindex: '-1', ...extra })}>${esc(it.label)}</a>`;
      return `${sep}<button${attrs({ type: 'button', class: cls, role: 'menuitem', 'data-value': it.value, disabled: Boolean(it.disabled), tabindex: '-1', ...extra })}>${esc(it.label)}</button>`;
    })
    .join('');
}

// ---------------------------------------------------------------------------------------------------------------
// sheet / confirm: native <dialog> as a bottom sheet; full width on phones, capped and centred when wide (fluid).
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ id: string, title: string, body: any, actions?: any, closeLabel?: string, attrs?: object, class?: string,
 *   placement?: 'panel'|'bottom', size?: 'sm', halves?: boolean, submit?: boolean }} o
 *   class: extra classes added to the dialog (the rds-sheet-d class always stays).
 *   placement 'panel': a right-hand panel from md (42rem) up, full screen below. Default: the bottom sheet.
 *   size 'sm': the narrow width. halves: the footer's buttons share the row equally (two-button footer).
 *   submit: adds the error slot (.rds-sheet-d__error, role alert) above the footer; sheetController fills it when a
 *   data-rds-submit handler throws. The footer (actions) stays pinned; only the body scrolls.
 *   Without these options the markup is the same as before 0.5.
 */
export function sheet(o) {
  if (!o.id) throw new Error('rds: sheet needs an id');
  const titleId = `${o.id}-title`;
  const cls = cx('rds-sheet-d', {
    'rds-sheet-d--panel': o.placement === 'panel',
    'rds-sheet-d--sm': o.size === 'sm',
  }, o.class);
  const err = o.submit ? `<p class="rds-sheet-d__error" role="alert" hidden></p>` : '';
  const footCls = cx('rds-sheet-d__actions', { 'rds-sheet-d__actions--halves': o.halves });
  return `<dialog${attrs({ class: cls, id: o.id, 'aria-labelledby': titleId, ...(o.attrs || {}) })}><div class="rds-sheet-d__panel"><header class="rds-sheet-d__head"><h2 class="rds-sheet-d__title" id="${esc(titleId)}">${esc(o.title)}</h2>${iconButton({ label: o.closeLabel || 'Close', icon: 'close', attrs: { 'data-rds-close': true } })}</header><div class="rds-sheet-d__body">${content(o.body)}</div>${err}${has(o.actions) ? `<footer class="${footCls}">${content(o.actions)}</footer>` : ''}</div></dialog>`;
}

/**
 * Confirm dialog markup: a sheet with a message, an optional note callout, an optional type-to-confirm input,
 * an optional reason textarea, an error slot (hidden) and two buttons (cancel, confirm).
 * danger:true marks a destructive action (alertdialog, red confirm button). Behaviour (showing, gating, pending
 * state, closing, focus) is in openConfirm() (confirm.js); this function only renders markup.
 * @param {{ id: string, title: string, message?: any, note?: any, danger?: boolean, role?: 'dialog'|'alertdialog',
 *   initialFocus?: 'cancel'|'confirm'|'heading', confirmLabel?: string, cancelLabel?: string, errorText?: string,
 *   typeToConfirm?: { value: string, label?: string }, reason?: { label?: string, min?: number, max?: number },
 *   noteTone?: 'info'|'danger' }} o
 *   note: text or raw() markup, shown as a callout with role=note. Text options are escaped unless raw().
 *   noteTone: 'info' (default) or 'danger' (error colour on the note's left border and text, like an inline error).
 *   typeToConfirm.value is compared with the typed text after trim, NFC and lower-casing.
 *   reason.min (default 3) and reason.max (default 500) bound the trimmed length of the reason.
 */
export function confirm(o) {
  if (!o || !o.id) throw new Error('rds: confirm needs an id');
  const role = o.role === 'dialog' || o.role === 'alertdialog' ? o.role : o.danger ? 'alertdialog' : 'dialog';
  const typeId = `${o.id}-type`;
  const reasonId = `${o.id}-reason`;
  const reasonMin = o.reason ? (o.reason.min ?? 3) : 0;
  const gated = Boolean(o.typeToConfirm) || reasonMin > 0; // OK starts disabled; the page script enables it
  const note = has(o.note) ? `<div${attrs({ class: cx('rds-confirm__note', { 'rds-confirm__note--danger': o.noteTone === 'danger' }), role: 'note' })}>${content(o.note)}</div>` : '';
  const typeField = o.typeToConfirm
    ? `<div class="rds-confirm__field"><label class="rds-confirm__label" for="${esc(typeId)}">${esc(o.typeToConfirm.label || 'Type to confirm')}</label><input${attrs({ type: 'text', class: 'rds-confirm__input rds-field__input', id: typeId, autocomplete: 'off', spellcheck: 'false', 'data-rds-type': true })}></div>`
    : '';
  const reasonField = o.reason
    ? `<div class="rds-confirm__field"><label class="rds-confirm__label" for="${esc(reasonId)}">${esc(o.reason.label || 'Reason')}</label><textarea${attrs({ class: 'rds-confirm__textarea rds-field__input', id: reasonId, rows: 3, maxlength: o.reason.max ?? 500, 'data-rds-reason': true })}></textarea></div>`
    : '';
  const body = `<p class="rds-sheet-d__text">${content(o.message)}</p>${note}${typeField}${reasonField}<p class="rds-confirm__error" role="alert" hidden></p>`;
  const ok = `<button${attrs({ type: 'button', class: cx('rds-btn', o.danger ? 'rds-btn--danger' : 'rds-btn--primary'), 'data-rds-confirm': true, 'data-danger': o.danger ? true : undefined, disabled: gated ? true : undefined })}>${esc(o.confirmLabel || 'OK')}</button>`;
  const cancel = `<button${attrs({ type: 'button', class: 'rds-btn rds-btn--ghost', 'data-rds-close': true })}>${esc(o.cancelLabel || 'Cancel')}</button>`;
  const dialogAttrs = { role, 'data-initial-focus': o.initialFocus };
  return sheet({ id: o.id, title: o.title, closeLabel: o.cancelLabel, body: raw(body), actions: raw(cancel + ok), attrs: dialogAttrs });
}

// ---------------------------------------------------------------------------------------------------------------
// infoTip: ⓘ toggletip for "why / what does this mean" help (conv §36: no hover-only help). Tap or click opens a
// small popover; a second tap, Escape or a tap outside closes it and Escape returns focus to the trigger.
// Behaviour is in menu-controller.js (data-rds-toggletip). Put one-line helper text on the page; use this for detail.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {string|object} text  popover content (escaped; pass raw() for markup)
 * @param {{ id: string, label: string, attrs?: object }} o  id: popover id; label: accessible name of the ⓘ button
 */
export function infoTip(text, o = {}) {
  if (!o.id) throw new Error('rds: infoTip needs an id (the trigger points at the popover with aria-controls)');
  if (!o.label) throw new Error('rds: infoTip needs a label (the accessible name of the ⓘ button)');
  const btn = `<button${attrs({ type: 'button', class: 'rds-tip__btn', 'aria-label': o.label, title: o.label, 'aria-expanded': 'false', 'aria-controls': o.id, 'data-rds-toggletip': true })}>${icon('information', 'rds-tip__icon')}</button>`;
  const pop = `<span${attrs({ class: 'rds-tip__pop', id: o.id, hidden: true })}>${content(text)}</span>`;
  return `<span${attrs({ class: 'rds-tip', ...(o.attrs || {}) })}>${btn}${pop}</span>`;
}

// ---------------------------------------------------------------------------------------------------------------
// timelineItem: one entry on a timeline. Variants: card (personal/family event) | band (a span, e.g. a reign)
// | quiet (context row, e.g. a historical event). The date column shows the year and an optional age line.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ date: string, sub?: string, title: any, kind?: any, body?: any, tag?: any, href?: string,
 *   variant?: 'card'|'band'|'quiet', external?: boolean, attrs?: object }} o
 */
export function timelineItem(o) {
  const variant = ['card', 'band', 'quiet'].includes(o.variant) ? o.variant : 'card';
  const date = `<div class="rds-tl__date"><span class="rds-tl__year">${esc(o.date)}</span>${has(o.sub) ? `<span class="rds-tl__sub">${esc(o.sub)}</span>` : ''}</div>`;
  const rail = `<div class="rds-tl__rail" aria-hidden="true"><span class="rds-tl__dot"></span></div>`;
  const inner = `${has(o.kind) ? `<span class="rds-tl__kind">${content(o.kind)}</span>` : ''}<span class="rds-tl__title">${has(o.tag) ? `${content(o.tag)} ` : ''}${content(o.title)}</span>${has(o.body) ? `<span class="rds-tl__body">${content(o.body)}</span>` : ''}`;
  const linkA = o.href ? { class: 'rds-tl__box', href: safeHref(o.href), ...(o.external ? { target: '_blank', rel: 'noopener' } : {}) } : null;
  const box = linkA ? `<a${attrs(linkA)}>${inner}</a>` : `<div class="rds-tl__box">${inner}</div>`;
  return `<li${attrs({ class: cx('rds-tl', `rds-tl--${variant}`), ...(o.attrs || {}) })}>${date}${rail}${box}</li>`;
}

/** Timeline wrapper: an ordered list of timelineItem() markup or option objects. */
export function timeline(items, o = {}) {
  const html = items.map((i) => (typeof i === 'string' ? i : timelineItem(i))).join('');
  return `<ol${attrs({ class: 'rds-timeline', 'aria-label': o.label })}>${html}</ol>`;
}

// ---------------------------------------------------------------------------------------------------------------
// emptyState: what to show when a list or page has nothing. Optional action (raw button/link markup).
// ---------------------------------------------------------------------------------------------------------------
/** @param {{ title: string, text?: string, action?: object, variant?: 'block'|'inline' }} o */
export function emptyState(o) {
  const variant = o.variant === 'inline' ? 'inline' : 'block';
  return `<div class="rds-empty rds-empty--${variant}" role="status"><p class="rds-empty__title">${esc(o.title)}</p>${has(o.text) ? `<p class="rds-empty__text">${esc(o.text)}</p>` : ''}${has(o.action) ? `<div class="rds-empty__action">${content(o.action)}</div>` : ''}</div>`;
}

/** Text button (for sheets, empty states). Variants: primary | ghost | danger | outline. */
export function button(label, o = {}) {
  const v = ['primary', 'ghost', 'danger', 'outline'].includes(o.variant) ? o.variant : 'primary';
  if (o.href) return `<a${attrs({ class: cx('rds-btn', `rds-btn--${v}`), href: safeHref(o.href), ...(o.attrs || {}) })}>${esc(label)}</a>`;
  return `<button${attrs({ type: o.type || 'button', class: cx('rds-btn', `rds-btn--${v}`), ...(o.attrs || {}) })}>${esc(label)}</button>`;
}

// ---------------------------------------------------------------------------------------------------------------
// tooltip: a short label on hover or keyboard focus of one trigger (a single element, raw markup). The trigger gets
// aria-describedby. The bubble shows with CSS (:hover, :focus-within), so it works without JS; Escape hides it
// through tooltipController (menu-controller.js), which sets data-rds-dismissed until the pointer or focus moves.
// Use it for a hint on an icon button. Anything needed to act goes in the visible label, not the tooltip.
// ---------------------------------------------------------------------------------------------------------------
/** @param {string} text  @param {{ id: string, child: string }} o  child: one element's raw markup, e.g. iconButton() output */
export function tooltip(text, o = {}) {
  if (!o.id) throw new Error('rds: tooltip needs an id (the trigger points at it with aria-describedby)');
  const child = String(o.child ?? '');
  if (!/^<[a-z][\w-]*[\s>]/i.test(child)) throw new Error('rds: tooltip child must be one element (raw markup)');
  const described = child.replace(/^<([a-z][\w-]*)/i, `<$1 aria-describedby="${esc(o.id)}"`);
  return `<span class="rds-tipwrap" data-rds-tooltip>${described}<span class="rds-tooltip" role="tooltip" id="${esc(o.id)}">${esc(text)}</span></span>`;
}

// ---------------------------------------------------------------------------------------------------------------
// popover: a text button that opens a panel of any content (filters, a summary, a short form), anchored to it.
// It reuses the toggletip behaviour of menuController: a second tap, Escape or a tap outside closes it, Escape
// returns focus to the trigger, and the panel flips above the trigger when there is no room below.
// ---------------------------------------------------------------------------------------------------------------
/** @param {{ id: string, label: string, body: any, attrs?: object }} o  label: the button text; body: panel content */
export function popover(o = {}) {
  if (!o.id) throw new Error('rds: popover needs an id (the trigger points at the panel with aria-controls)');
  if (!o.label) throw new Error('rds: popover needs a label (the trigger text)');
  const btn = `<button${attrs({ type: 'button', class: 'rds-btn rds-btn--outline rds-popover__trigger', 'aria-expanded': 'false', 'aria-controls': o.id, 'data-rds-toggletip': true, ...(o.attrs || {}) })}>${esc(o.label)}</button>`;
  return `<span class="rds-popover">${btn}<span class="rds-popover__panel" id="${esc(o.id)}" hidden>${content(o.body)}</span></span>`;
}

// ---------------------------------------------------------------------------------------------------------------
// pageHeader / recordHeader: the title block of a page. Back link ("← Listings"), h1 + action in one title row
// (wraps on phone), subtitle and meta. recordHeader adds the tags slot and an external link (opens a new tab).
// ---------------------------------------------------------------------------------------------------------------
function backLink(back) {
  if (!back) return '';
  return `<a${attrs({ class: 'rds-page-header__back', href: safeHref(back.href) })}>${icon('arrow-left')}<span>${esc(back.label)}</span></a>`;
}

/**
 * @param {{ title: string, back?: { label: string, href: string }, subtitle?: any, meta?: any, actions?: any, level?: 1|2 }} o
 */
export function pageHeader(o = {}) {
  const level = o.level === 2 ? 2 : 1;
  const tagName = `h${level}`;
  const sub = has(o.subtitle) ? `<p class="rds-page-header__subtitle">${content(o.subtitle)}</p>` : '';
  const meta = has(o.meta) ? `<p class="rds-page-header__meta">${content(o.meta)}</p>` : '';
  const actions = has(o.actions) ? `<div class="rds-page-header__actions">${content(o.actions)}</div>` : '';
  return `<header class="rds-page-header">${backLink(o.back)}<div class="rds-page-header__title-row"><${tagName} class="rds-page-header__title rds-page-header__title--${level}">${esc(o.title)}</${tagName}>${actions}</div>${sub}${meta}</header>`;
}

/**
 * @param {{ title: string, back?: { label: string, href: string }, tags?: any, external?: { label: string, href: string },
 *   actions?: any, labels?: { newTab?: string } }} o
 */
export function recordHeader(o = {}) {
  const newTab = (o.labels && o.labels.newTab) || 'opens in a new tab';
  const tags = has(o.tags) ? `<div class="rds-record-header__tags">${content(o.tags)}</div>` : '';
  const ext = o.external
    ? `<a${attrs({ class: 'rds-link rds-record-header__ext', href: safeHref(o.external.href), target: '_blank', rel: 'noopener noreferrer' })}>${esc(o.external.label)}${icon('launch')}<span class="rds-vh"> (${esc(newTab)})</span></a>`
    : '';
  const actions = has(o.actions) ? `<div class="rds-record-header__actions">${content(o.actions)}</div>` : '';
  return `<header class="rds-record-header">${backLink(o.back)}<div class="rds-record-header__row"><div class="rds-record-header__main"><div class="rds-record-header__title-row"><h1 class="rds-record-header__title">${esc(o.title)}</h1>${ext}</div>${tags}</div>${actions}</div></header>`;
}

// ---------------------------------------------------------------------------------------------------------------
// skipLink: the first focusable element of a page; hidden until it has focus.
// ---------------------------------------------------------------------------------------------------------------
/** @param {{ href?: string, label?: string }} [o]  default: #main, "Skip to content" */
export function skipLink(o = {}) {
  return `<a${attrs({ class: 'rds-skip-link', href: safeHref(o.href || '#main') })}>${esc(o.label || 'Skip to content')}</a>`;
}

// ---------------------------------------------------------------------------------------------------------------
// publicFrame / authCard: a signed-out page. A g100 top bar with the wordmark slot, a centred card at the content
// width and an optional footer line. Plain-HTML classes rk-public-*; tokens only.
// ---------------------------------------------------------------------------------------------------------------
/**
 * @param {{ brand?: any, barEnd?: any, body?: any, footer?: any, skipLabel?: string, mainId?: string }} o
 *   brand: the wordmark (e.g. raw('<img ...>') with reika-logo-dark.png on the dark bar). body: usually authCard().
 */
export function publicFrame(o = {}) {
  const id = o.mainId || 'main';
  const barEnd = has(o.barEnd) ? `<div class="rk-public-bar__end">${content(o.barEnd)}</div>` : '';
  const bar = `<header class="rk-public-bar cds--g100"><div class="rk-public-bar__brand">${content(o.brand)}</div>${barEnd}</header>`;
  const footer = has(o.footer) ? `<footer class="rk-public-footer">${content(o.footer)}</footer>` : '';
  return `<div class="rk-public">${skipLink({ href: `#${id}`, label: o.skipLabel })}${bar}<main${attrs({ id, class: 'rk-public-main' })}>${content(o.body)}</main>${footer}</div>`;
}

/** @param {{ logo?: any, title: string, body?: any, footer?: any }} o  logo: the card's logo slot (raw markup). */
export function authCard(o = {}) {
  const logo = has(o.logo) ? `<div class="rk-public-card__logo cds--g100">${content(o.logo)}</div>` : '';
  const body = has(o.body) ? `<div class="rk-public-card__body">${content(o.body)}</div>` : '';
  const foot = has(o.footer) ? `<div class="rk-public-card__foot">${content(o.footer)}</div>` : '';
  return `<section class="rk-public-card">${logo}<h1 class="rk-public-card__title">${esc(o.title)}</h1>${body}${foot}</section>`;
}

// ---------------------------------------------------------------------------------------------------------------
// themeChoice: light, system or dark as three 44px segments (radio inputs, so the choice works without JS and the
// arrow keys work natively). themeController (controls.js) applies it: data-theme on <html>, the Carbon theme class.
// ---------------------------------------------------------------------------------------------------------------
export const THEME_MODES = ['system', 'light', 'dark'];

/** @param {{ name?: string, value?: string, labels?: { legend?: string, system?: string, light?: string, dark?: string } }} o */
export function themeChoice(o = {}) {
  const L = { legend: 'Theme', system: 'System', light: 'Light', dark: 'Dark', ...(o.labels || {}) };
  const name = o.name || 'rds-theme';
  const value = THEME_MODES.includes(o.value) ? o.value : 'system';
  const options = THEME_MODES.map((mode) => {
    const id = `${name}-${mode}`;
    return `<span class="rds-theme-choice__option"><input${attrs({ type: 'radio', class: 'rds-theme-choice__input', name, id, value: mode, checked: mode === value, 'data-rds-theme': true })}><label class="rds-theme-choice__label" for="${esc(id)}">${esc(L[mode])}</label></span>`;
  }).join('');
  return `<fieldset class="rds-theme-choice"><legend class="rds-theme-choice__legend">${esc(L.legend)}</legend><div class="rds-theme-choice__row">${options}</div></fieldset>`;
}

// Language select: vi, en, Chinese (Simplified), Japanese, Korean. Each option carries its lang, so the CJK names use
// the CJK fallback of --rk-font-sans.
export const LANGUAGES = [
  { value: 'vi', label: 'Tiếng Việt', lang: 'vi' },
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'zh-Hans', label: '简体中文', lang: 'zh-Hans' },
  { value: 'ja', label: '日本語', lang: 'ja' },
  { value: 'ko', label: '한국어', lang: 'ko' },
];

/** @param {{ id?: string, name?: string, value?: string, label?: string }} o */
export function languageSelect(o = {}) {
  const id = o.id || 'rds-lang';
  const opts = LANGUAGES.map((l) => `<option${attrs({ value: l.value, lang: l.lang, selected: l.value === o.value })}>${esc(l.label)}</option>`).join('');
  return `<div class="rds-lang"><label class="rds-lang__label" for="${esc(id)}">${esc(o.label || 'Language')}</label><select${attrs({ id, name: o.name || 'lang', class: 'rds-lang__select' })}>${opts}</select></div>`;
}

// ---------------------------------------------------------------------------------------------------------------
// stateBlock: one block for success, error, expired, redirecting and empty. Error and expired are role alert;
// the others are role status. redirecting is aria-busy with a spinner. action: raw link or button markup.
// ---------------------------------------------------------------------------------------------------------------
export const STATE_KINDS = ['success', 'error', 'expired', 'redirecting', 'empty'];
const STATE_ICON = { success: 'checkmark-filled', error: 'error-filled', expired: 'time', redirecting: 'renew', empty: 'information' };

/** @param {{ kind: string, title: string, message?: any, action?: any }} o */
export function stateBlock(o = {}) {
  const kind = STATE_KINDS.includes(o.kind) ? o.kind : 'empty';
  if (!o.title) throw new Error('rds: stateBlock needs a title');
  const role = kind === 'error' || kind === 'expired' ? 'alert' : 'status';
  const glyph = kind === 'redirecting' ? '<span class="rds-state__spinner" aria-hidden="true"></span>' : icon(STATE_ICON[kind], 'rds-state__icon');
  const msg = has(o.message) ? `<p class="rds-state__message">${content(o.message)}</p>` : '';
  const action = has(o.action) ? `<div class="rds-state__actions">${content(o.action)}</div>` : '';
  return `<div${attrs({ class: `rds-state rds-state--${kind}`, role, 'data-kind': kind, 'aria-busy': kind === 'redirecting' ? 'true' : undefined })}>${glyph}<p class="rds-state__title">${esc(o.title)}</p>${msg}${action}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------
// lockedState: the user may not use this part of the app (for example "needs finance role"). Says which role
// is needed; the action (raw markup, e.g. a link to request access) is optional.
// ---------------------------------------------------------------------------------------------------------------
/** @param {{ title: string, role?: string, message?: any, action?: any }} o */
export function lockedState(o = {}) {
  const role = has(o.role) ? `<p class="rds-locked__role">${esc(o.role)}</p>` : '';
  const msg = has(o.message) ? `<p class="rds-locked__message">${content(o.message)}</p>` : '';
  const action = has(o.action) ? `<div class="rds-locked__actions">${content(o.action)}</div>` : '';
  return `<div class="rds-locked" role="note">${icon('locked', 'rds-locked__icon')}<p class="rds-locked__title">${esc(o.title)}</p>${role}${msg}${action}</div>`;
}

// ---------------------------------------------------------------------------------------------------------------
// syncIndicator: what the data layer is doing, in one line (role status). Input: the structural sync state
// { status, lastSyncAt, queued, error }, the same shape as @reika-ds/data createSync(). Priority: offline, error,
// syncing, queued (count), synced (time), idle. labels: override any text; {time} and {count} are filled in.
// ---------------------------------------------------------------------------------------------------------------
export const SYNC_LABELS = {
  synced: 'Synced at {time}',
  queued: '{count} waiting to sync',
  offline: 'Offline',
  error: 'Sync failed',
  syncing: 'Syncing',
  idle: 'Not synced yet',
};

/** Local time as HH:mm (24 hours): the default for {time}. */
export function clock24(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** @returns {{ kind: 'offline'|'error'|'syncing'|'queued'|'synced'|'idle', text: string }} */
export function syncText(state = {}, labels = {}, formatTime) {
  const L = { ...SYNC_LABELS, ...labels };
  const queued = Number(state.queued) || 0;
  const fmt = formatTime || clock24;
  const last = state.lastSyncAt === null || state.lastSyncAt === undefined || state.lastSyncAt === '' ? null : new Date(state.lastSyncAt);
  const at = last && !Number.isNaN(last.getTime()) ? fmt(last) : '';
  if (state.status === 'offline') return { kind: 'offline', text: queued ? `${L.offline} · ${L.queued.replace('{count}', String(queued))}` : L.offline };
  if (state.error) return { kind: 'error', text: L.error };
  if (state.status === 'syncing') return { kind: 'syncing', text: L.syncing };
  if (queued > 0) return { kind: 'queued', text: L.queued.replace('{count}', String(queued)) };
  if (at) return { kind: 'synced', text: L.synced.replace('{time}', at) };
  return { kind: 'idle', text: L.idle };
}

/** @param {{ status?: string, lastSyncAt?: any, queued?: number, error?: any }} state  @param {{ labels?: object, formatTime?: (d: Date) => string }} [o] */
export function syncIndicator(state = {}, o = {}) {
  const { kind, text } = syncText(state, o.labels, o.formatTime);
  return `<p class="rds-sync rds-sync--${kind}" role="status" aria-live="polite" data-kind="${kind}"><span class="rds-sync__dot" aria-hidden="true"></span><span class="rds-sync__text">${esc(text)}</span></p>`;
}

/** Outbox banner: the changes waiting to be sent. Renders nothing at count 0. action: raw retry button markup. */
export function outboxBanner(o = {}) {
  const n = Number(o.count) || 0;
  if (n <= 0) return '';
  const text = ((o.labels && o.labels.text) || '{count} changes waiting to send').replace('{count}', String(n));
  const action = has(o.action) ? `<div class="rds-outbox__action">${content(o.action)}</div>` : '';
  return `<div class="rds-outbox" role="status"><p class="rds-outbox__text">${esc(text)}</p>${action}</div>`;
}

/**
 * MaskedValue: "•••• 123" (the last `keep` characters). canReveal adds a 44px show/hide button; the full value is
 * written into the markup only then, so a value the user may not see is never in the page.
 * @param {string} value  @param {{ keep?: number, canReveal?: boolean, labels?: { show?: string, hide?: string } }} [o]
 */
export function maskedValue(value, o = {}) {
  const v = String(value ?? '');
  const keep = o.keep ?? 3;
  const masked = v ? `••••${v.slice(-keep)}` : '—';
  const L = { show: 'Show', hide: 'Hide', ...(o.labels || {}) };
  if (!o.canReveal) return `<span class="rds-masked"><span class="rds-masked__mask">${esc(masked)}</span></span>`;
  return `<span class="rds-masked"><span class="rds-masked__mask">${esc(masked)}</span><span class="rds-masked__full" hidden>${esc(v)}</span><button${attrs({ type: 'button', class: 'rds-ibtn rds-masked__btn', 'aria-pressed': 'false', 'aria-label': L.show, title: L.show, 'data-rds-reveal': true, 'data-label-show': L.show, 'data-label-hide': L.hide })}>${icon('view')}</button></span>`;
}
