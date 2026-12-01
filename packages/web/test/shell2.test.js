// @vitest-environment jsdom
// Shell part 2 (1.0): menu keys, tooltip Esc, sheet submit contract, toolbar filters, theme, sync and states.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as W from '../src/index.js';

const press = (key, target = document) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const tap = (el) => {
  el.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }));
  el.click();
};
const dom = (html) => {
  document.body.innerHTML = html;
  return document.body;
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function showModal() { this.open = true; this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function close(v = '') {
    this.open = false;
    this.removeAttribute('open');
    this.returnValue = v;
    this.dispatchEvent(new Event('close'));
  };
});

describe('menu keyboard (menuController)', () => {
  let ctl;
  afterEach(() => ctl?.destroy());

  it('opens on the trigger, moves with arrows, Home and End, and Escape returns focus to the trigger', () => {
    dom(W.iconButton({ label: 'Thêm', icon: 'add', haspopup: 'menu', controls: 'm1', expanded: false }) +
      W.menu({ id: 'm1', label: 'Hành động', items: [{ label: 'Sửa' }, { label: 'Nhân bản' }, { label: 'Xóa', tone: 'danger' }] }));
    ctl = W.menuController(document);
    const trigger = document.querySelector('[aria-haspopup="menu"]');
    tap(trigger);
    const items = [...document.querySelectorAll('#m1 [role="menuitem"]')];
    expect(document.activeElement).toBe(items[0]);
    press('ArrowDown');
    expect(document.activeElement).toBe(items[1]);
    press('End');
    expect(document.activeElement).toBe(items[2]);
    press('ArrowDown'); // wraps to the first item
    expect(document.activeElement).toBe(items[0]);
    press('Home');
    expect(document.activeElement).toBe(items[0]);
    press('Escape');
    expect(document.getElementById('m1').hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab closes the menu without trapping focus', () => {
    dom(W.iconButton({ label: 'Thêm', icon: 'add', haspopup: 'menu', controls: 'm2' }) + W.menu({ id: 'm2', items: [{ label: 'A' }] }));
    ctl = W.menuController(document);
    tap(document.querySelector('[aria-haspopup="menu"]'));
    press('Tab');
    expect(document.getElementById('m2').hidden).toBe(true);
  });
});

describe('tooltip', () => {
  let ctl;
  afterEach(() => ctl?.destroy());

  it('renders a role tooltip linked by aria-describedby, with the trigger still a button', () => {
    const html = W.tooltip('Sao chép liên kết', { id: 'tip-1', child: W.iconButton({ label: 'Sao chép', icon: 'copy' }) });
    dom(html);
    const trigger = document.querySelector('button');
    expect(trigger.getAttribute('aria-describedby')).toBe('tip-1');
    expect(document.getElementById('tip-1').getAttribute('role')).toBe('tooltip');
    expect(() => W.tooltip('x', { id: 't', child: 'plain text' })).toThrow();
  });

  it('Escape dismisses the bubble of the focused trigger; focus moving away clears the dismissal', () => {
    dom(W.tooltip('Lưu', { id: 'tip-2', child: W.iconButton({ label: 'Lưu', icon: 'star' }) }));
    ctl = W.tooltipController(document);
    const wrap = document.querySelector('[data-rds-tooltip]');
    const btn = wrap.querySelector('button');
    btn.focus();
    press('Escape');
    expect(wrap.hasAttribute('data-rds-dismissed')).toBe(true);
    btn.blur();
    btn.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(wrap.hasAttribute('data-rds-dismissed')).toBe(false);
  });
});

describe('web sheet submit contract', () => {
  let ctl;
  afterEach(() => ctl?.destroy());
  const page = () =>
    dom(
      '<button id="go" data-rds-open="s-submit">Mở</button>' +
        W.sheet({
          id: 's-submit',
          title: 'Lưu thay đổi',
          body: '<p>Nội dung</p>',
          submit: true,
          halves: true,
          placement: 'panel',
          size: 'sm',
          actions: W.raw(W.button('Hủy', { variant: 'ghost', attrs: { 'data-rds-close': true } }) + W.button('Lưu', { attrs: { 'data-rds-submit': 'save' } })),
        }),
    );
  const dlg = () => document.getElementById('s-submit');
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('keeps the sheet open when the handler returns false, and closes when it returns nothing', async () => {
    page();
    const handler = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(undefined);
    ctl = W.sheetController(document, { onSubmit: handler });
    tap(document.getElementById('go'));
    expect(dlg().open).toBe(true);
    tap(dlg().querySelector('[data-rds-submit]'));
    await flush();
    expect(dlg().open).toBe(true);
    tap(dlg().querySelector('[data-rds-submit]'));
    await flush();
    expect(dlg().open).toBe(false);
    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler.mock.calls[0][0].name).toBe('save');
  });

  it('a throwing handler keeps the sheet open and shows the message in the error slot', async () => {
    page();
    ctl = W.sheetController(document, { onSubmit: () => { throw new Error('Không lưu được'); } });
    tap(document.getElementById('go'));
    tap(dlg().querySelector('[data-rds-submit]'));
    await flush();
    expect(dlg().open).toBe(true);
    const slot = dlg().querySelector('.rds-sheet-d__error');
    expect(slot.textContent).toBe('Không lưu được');
    expect(slot.hidden).toBe(false);
    expect(dlg().querySelector('[data-rds-submit]').disabled).toBe(false);
  });

  it('a rejected promise also keeps it open; the sheet id picks the handler from an object', async () => {
    page();
    ctl = W.sheetController(document, { onSubmit: { 's-submit': () => Promise.reject(new Error('Mạng lỗi')) } });
    tap(document.getElementById('go'));
    tap(dlg().querySelector('[data-rds-submit]'));
    await flush();
    expect(dlg().open).toBe(true);
    expect(dlg().querySelector('.rds-sheet-d__error').textContent).toBe('Mạng lỗi');
  });

  it('the panel, sm and halves options add classes; without them the markup is unchanged', () => {
    dom(W.sheet({ id: 'plain', title: 'T', body: 'b' }));
    expect(document.getElementById('plain').className).toBe('rds-sheet-d');
    expect(document.querySelector('.rds-sheet-d__error')).toBeNull();
    dom(W.sheet({ id: 'x', title: 'T', body: 'b', placement: 'panel', size: 'sm', halves: true, actions: 'a' }));
    const d = document.getElementById('x');
    expect(d.classList.contains('rds-sheet-d--panel')).toBe(true);
    expect(d.classList.contains('rds-sheet-d--sm')).toBe(true);
    expect(d.querySelector('.rds-sheet-d__actions--halves')).not.toBeNull();
  });
});

describe('toolbar filters', () => {
  let ctl;
  afterEach(() => {
    ctl?.destroy?.();
    delete window.matchMedia;
  });
  const html = () =>
    W.toolbar({
      id: 'tb',
      search: { label: 'Tìm' },
      filters: W.raw('<label>Trạng thái <select><option>Mở</option></select></label><label>Khu vực <select><option>HCM</option></select></label>'),
      filterCount: 2,
      filterSheetId: 'tb-sheet',
      chips: [{ label: 'Mở', href: '?status=' }, { label: 'HCM', href: '?area=' }],
      clear: { href: '?' },
      actions: [{ label: 'Thêm', icon: 'add' }],
    });

  it('shows the Filter button with the count badge, the chips and Clear filters', () => {
    dom(html());
    const btn = document.querySelector('.rds-tbar__filter');
    expect(btn.getAttribute('data-rds-open')).toBe('tb-sheet');
    expect(btn.querySelector('.rds-tbar__badge').textContent).toBe('2');
    expect(document.querySelectorAll('.rds-chip')).toHaveLength(2);
    expect(document.querySelector('.rds-tbar__clear').getAttribute('href')).toBe('?');
  });

  it('no count badge without active filters', () => {
    dom(W.toolbar({ filters: 'x', filterCount: 0, search: { label: 's' } }));
    expect(document.querySelector('.rds-tbar__badge')).toBeNull();
  });

  it('at phone width (toolbarController) the filters move into the sheet and the toolbar gets rds-tbar--phone', () => {
    dom(html() + '');
    const mq = { matches: true, addEventListener() {}, removeEventListener() {} };
    window.matchMedia = () => mq;
    ctl = W.toolbarController(document);
    const tb = document.querySelector('[data-rds-toolbar]');
    expect(tb.classList.contains('rds-tbar--phone')).toBe(true);
    expect(document.querySelector('#tb-sheet .rds-tbar__sheet-body .rds-tbar__filters')).not.toBeNull();
    mq.matches = false;
    ctl.apply();
    expect(tb.classList.contains('rds-tbar--phone')).toBe(false);
    expect(document.querySelector('.rds-tbar__home .rds-tbar__filters')).not.toBeNull();
  });

  it('the Filter button opens the sheet through sheetController', () => {
    dom(html());
    const sheetCtl = W.sheetController(document);
    tap(document.querySelector('.rds-tbar__filter'));
    expect(document.getElementById('tb-sheet').open).toBe(true);
    sheetCtl.destroy();
  });
});

describe('theme choice', () => {
  let ctl;
  afterEach(() => {
    ctl?.destroy();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
    window.localStorage.clear();
  });

  it('renders three radios with system checked by default', () => {
    dom(W.themeChoice({ name: 't', labels: { legend: 'Giao diện', system: 'Hệ thống', light: 'Sáng', dark: 'Tối' } }));
    const radios = [...document.querySelectorAll('input[type=radio]')];
    expect(radios.map((r) => r.value)).toEqual(['system', 'light', 'dark']);
    expect(radios[0].checked).toBe(true);
  });

  it('applies data-theme and the Carbon theme class on change, and stores the choice', () => {
    dom(W.themeChoice({ name: 't' }));
    ctl = W.themeController(document, { storageKey: 'test-theme' });
    const dark = document.querySelector('input[value=dark]');
    dark.checked = true;
    dark.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('cds--g100')).toBe(true);
    expect(window.localStorage.getItem('test-theme')).toBe('dark');
    const light = document.querySelector('input[value=light]');
    light.checked = true;
    light.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('cds--g100')).toBe(false);
    const system = document.querySelector('input[value=system]');
    system.checked = true;
    system.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('the app frame follows the choice (its theme attribute)', () => {
    document.body.innerHTML = '<rds-app-frame app-name="x"></rds-app-frame>';
    dom(W.themeChoice({ name: 'f' }) + '<rds-app-frame app-name="x"></rds-app-frame>');
    ctl = W.themeController(document);
    const dark = document.querySelector('input[value=dark]');
    dark.checked = true;
    dark.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.querySelector('rds-app-frame').getAttribute('theme')).toBe('dark');
  });

  it('restores the stored choice on start', () => {
    window.localStorage.setItem('restore-theme', 'dark');
    dom(W.themeChoice({ name: 'r' }));
    ctl = W.themeController(document, { storageKey: 'restore-theme' });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.querySelector('input[value=dark]').checked).toBe(true);
  });

  it('keeps working when storage throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    dom(W.themeChoice({ name: 'b' }));
    expect(() => { ctl = W.themeController(document); }).not.toThrow();
    spy.mockRestore();
  });

  it('the language select lists vi, en, zh-Hans, ja and ko with lang attributes', () => {
    dom(W.languageSelect({ value: 'ja' }));
    const opts = [...document.querySelectorAll('select option')];
    expect(opts.map((o) => o.value)).toEqual(['vi', 'en', 'zh-Hans', 'ja', 'ko']);
    expect(opts.map((o) => o.lang)).toEqual(['vi', 'en', 'zh-Hans', 'ja', 'ko']);
    expect(document.querySelector('select').value).toBe('ja');
  });
});

describe('sync indicator', () => {
  const at = new Date('2026-12-01T09:05:00');
  const fmt = () => '09:05';
  it.each([
    [{ status: 'synced', lastSyncAt: at, queued: 0, error: null }, 'Synced at 09:05', 'synced'],
    [{ status: 'idle', lastSyncAt: null, queued: 3, error: null }, '3 waiting to sync', 'queued'],
    [{ status: 'offline', lastSyncAt: at, queued: 0, error: null }, 'Offline', 'offline'],
    [{ status: 'error', lastSyncAt: at, queued: 0, error: 'HTTP 500' }, 'Sync failed', 'error'],
    [{ status: 'syncing', lastSyncAt: at, queued: 0, error: null }, 'Syncing', 'syncing'],
    [{ status: 'idle', lastSyncAt: null, queued: 0, error: null }, 'Not synced yet', 'idle'],
  ])('%j renders "%s"', (state, text, kind) => {
    const out = W.syncText(state, {}, fmt);
    expect(out).toEqual({ kind, text });
    dom(W.syncIndicator(state, { formatTime: fmt }));
    expect(document.querySelector('[role=status]').textContent).toBe(text);
    expect(document.querySelector('[role=status]').getAttribute('data-kind')).toBe(kind);
  });

  it('takes Vietnamese labels with {time} and {count}', () => {
    const labels = { synced: 'Đã đồng bộ lúc {time}', queued: '{count} thay đổi đang chờ' };
    expect(W.syncText({ status: 'synced', lastSyncAt: at }, labels, fmt).text).toBe('Đã đồng bộ lúc 09:05');
    expect(W.syncText({ queued: 2 }, labels, fmt).text).toBe('2 thay đổi đang chờ');
  });

  it('outbox banner renders only with changes waiting', () => {
    expect(W.outboxBanner({ count: 0 })).toBe('');
    dom(W.outboxBanner({ count: 4, action: W.raw(W.button('Gửi lại', { variant: 'ghost' })) }));
    expect(document.querySelector('.rds-outbox__text').textContent).toBe('4 changes waiting to send');
  });
});

describe('state blocks, locked state, masked value', () => {
  it('stateBlock: role alert for error and expired, status for the rest; redirecting is busy', () => {
    for (const kind of ['success', 'error', 'expired', 'redirecting', 'empty']) {
      dom(W.stateBlock({ kind, title: 'T' }));
      const el = document.querySelector('.rds-state');
      expect(el.getAttribute('data-kind')).toBe(kind);
      expect(el.getAttribute('role')).toBe(kind === 'error' || kind === 'expired' ? 'alert' : 'status');
      expect(el.hasAttribute('aria-busy')).toBe(kind === 'redirecting');
    }
    expect(() => W.stateBlock({ kind: 'error' })).toThrow();
  });

  it('lockedState names the role needed', () => {
    dom(W.lockedState({ title: 'Cần quyền tài chính', role: 'Vai trò: Tài chính' }));
    expect(document.querySelector('.rds-locked__role').textContent).toBe('Vai trò: Tài chính');
  });

  it('maskedValue shows the last three characters; the full value is in the page only when reveal is allowed', () => {
    dom(W.maskedValue('0123456789'));
    expect(document.querySelector('.rds-masked__mask').textContent).toBe('••••789');
    expect(document.body.innerHTML).not.toContain('0123456789');
    dom(W.maskedValue('0123456789', { canReveal: true }));
    expect(document.body.innerHTML).toContain('0123456789');
    expect(document.querySelector('[data-rds-reveal]').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('page header, record header, public frame, skip link', () => {
  it('pageHeader: back link, h1 with its action in the title row', () => {
    dom(W.pageHeader({ title: 'Tin đăng', back: { label: 'Danh sách', href: '/listings' }, actions: W.raw(W.button('Thêm')) }));
    expect(document.querySelector('.rds-page-header__back').getAttribute('href')).toBe('/listings');
    const row = document.querySelector('.rds-page-header__title-row');
    expect(row.querySelector('h1').textContent).toBe('Tin đăng');
    expect(row.querySelector('.rds-page-header__actions button')).not.toBeNull();
  });

  it('recordHeader: tags, external link that opens a new tab, actions', () => {
    dom(W.recordHeader({ title: 'Hồ sơ 12', tags: W.raw(W.tag('Mở')), external: { label: 'Xem trên web', href: 'https://example.com/12' }, actions: W.raw(W.button('Sửa')) }));
    const ext = document.querySelector('.rds-record-header__ext');
    expect(ext.getAttribute('target')).toBe('_blank');
    expect(ext.getAttribute('rel')).toBe('noopener noreferrer');
    expect(document.querySelector('.rds-record-header__tags .rds-tag')).not.toBeNull();
    expect(document.querySelector('.rds-record-header__actions button')).not.toBeNull();
  });

  it('publicFrame: skip link to main, g100 bar with the brand slot, card and footer', () => {
    dom(W.publicFrame({ brand: W.raw('<img src="reika-logo-dark.png" alt="REIKA">'), body: W.raw(W.authCard({ title: 'Đăng nhập', body: 'form' })), footer: 'Liên hệ' }));
    expect(document.querySelector('.rk-public .rds-skip-link').getAttribute('href')).toBe('#main');
    expect(document.querySelector('.rk-public-bar.cds--g100 img').getAttribute('src')).toBe('reika-logo-dark.png');
    expect(document.querySelector('main#main .rk-public-card h1').textContent).toBe('Đăng nhập');
    expect(document.querySelector('.rk-public-footer').textContent).toBe('Liên hệ');
  });
});
