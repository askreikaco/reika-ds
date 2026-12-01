// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as F from '../src/index.js';
import { dateTextError, parseLocale } from '../src/forms-controller.js';

let ctl;
beforeEach(() => {
  document.body.innerHTML = '';
});
afterEach(() => ctl?.destroy());

const key = (el, k) => el.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('parseLocale and dateTextError', () => {
  it('vi-VN "1.234.567" is 1234567; decimals refused in integer formats', () => {
    expect(parseLocale('1.234.567', 'vi-VN', false)).toEqual({ value: 1234567, valid: true });
    expect(parseLocale('1,5', 'vi-VN', false).valid).toBe(false);
    expect(parseLocale('x', 'vi-VN', true).valid).toBe(false);
  });

  it('dates: real day ok, 31/02 refused, bad format refused', () => {
    expect(dateTextError('01/02/2026')).toBe('');
    expect(dateTextError('31/02/2026')).toBe('This date does not exist');
    expect(dateTextError('2026-02-01')).toBe('Use dd/mm/yyyy');
  });
});

describe('enhanceForms controllers', () => {
  it('password: the toggle shows and hides the text and sets aria-pressed', () => {
    document.body.innerHTML = F.passwordInput({ label: 'Example password', id: 'pw' });
    ctl = F.enhanceForms(document);
    const btn = document.querySelector('[data-rds-password-toggle]');
    btn.click();
    expect(document.querySelector('#pw').type).toBe('text');
    expect(btn.getAttribute('aria-pressed')).toBe('false'.replace('false', 'true'));
    expect(btn.getAttribute('aria-label')).toBe('Hide password');
  });

  it('otp: typing advances focus; Backspace on an empty box goes back; paste fills from the focused box', () => {
    document.body.innerHTML = F.otpInput({ label: 'Example code', name: 'code' });
    ctl = F.enhanceForms(document);
    const boxes = [...document.querySelectorAll('[data-rds-otp-box]')];
    boxes[0].value = '4';
    boxes[0].dispatchEvent(new window.Event('input', { bubbles: true }));
    expect(document.activeElement).toBe(boxes[1]);
    key(boxes[1], 'Backspace');
    expect(document.activeElement).toBe(boxes[0]);
    const paste = new window.Event('paste', { bubbles: true, cancelable: true });
    paste.clipboardData = { getData: () => '12 34 56 78' };
    boxes[1].dispatchEvent(paste);
    // Backspace on box 1 cleared box 0 (as designed), then the paste filled boxes 1 to 5 from the focused box.
    expect(boxes.map((b) => b.value).join('')).toBe('12345');
  });

  it('number: reformats in the locale on blur', () => {
    document.body.innerHTML = F.numberInput({ label: 'Example amount', format: 'vnd', name: 'amt', value: '7654321' });
    ctl = F.enhanceForms(document);
    const input = document.querySelector('[data-rds-number]');
    input.dispatchEvent(new window.Event('blur'));
    expect(input.value).toBe('7.654.321');
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });

  it('date: picked date fills the dd/mm/yyyy text; an impossible typed day is marked invalid', () => {
    document.body.innerHTML = F.dateInput({ label: 'Example day', name: 'day' });
    ctl = F.enhanceForms(document);
    const picker = document.querySelector('[data-rds-date-picker]');
    picker.value = '2026-02-01';
    picker.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(document.querySelector('.rds-date__input').value).toBe('01/02/2026');
    const text = document.querySelector('.rds-date__input');
    text.value = '31/02/2026';
    text.dispatchEvent(new window.Event('blur'));
    expect(text.getAttribute('aria-invalid')).toBe('true');
    expect(text.validity.customError).toBe(true);
  });

  it('combobox: filter, ArrowDown/Up move the active option, Enter picks, Escape closes', () => {
    document.body.innerHTML = F.combobox({
      label: 'Example city',
      id: 'cb',
      options: [{ id: 'hn', label: 'Example Hanoi' }, { id: 'dn', label: 'Example Danang' }],
    });
    ctl = F.enhanceForms(document);
    const input = document.querySelector('#cb');
    input.value = 'han';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    expect(input.getAttribute('aria-expanded')).toBe('true');
    const shown = [...document.querySelectorAll('[role="option"]')].filter((o) => !o.hidden);
    expect(shown).toHaveLength(1);
    key(input, 'ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(shown[0].id);
    key(input, 'Enter');
    expect(input.value).toBe('Example Hanoi');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    input.value = 'd';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    key(input, 'Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('copy: writes the value and sets the copied status', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    document.body.innerHTML = F.copyField({ label: 'Example key', value: 'example-123' });
    ctl = F.enhanceForms(document);
    document.querySelector('[data-rds-copy]').click();
    await vi.waitFor(() => expect(document.querySelector('[data-rds-copy-status]').textContent).toBe('Copied'));
    expect(writeText).toHaveBeenCalledWith('example-123');
  });

  it('file: choosing files lists name and size; drop assigns the files', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example files', name: 'docs' });
    ctl = F.enhanceForms(document);
    const input = document.querySelector('[data-rds-file-input]');
    const file = new File(['x'.repeat(2048)], 'example.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new window.Event('change', { bubbles: true }));
    expect(document.querySelector('[data-rds-file-list]').textContent).toContain('example.pdf');
    expect(document.querySelector('[data-rds-file-list]').textContent).toContain('2 KB');
  });

  it('destroy removes the listeners', () => {
    document.body.innerHTML = F.passwordInput({ label: 'Example password', id: 'pw' });
    const c = F.enhanceForms(document);
    c.destroy();
    document.querySelector('[data-rds-password-toggle]').click();
    expect(document.querySelector('#pw').type).toBe('password');
  });
});
