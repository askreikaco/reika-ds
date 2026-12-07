// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import * as F from '../src/index.js';
import { raw } from '../src/index.js';

const dom = (html) => {
  document.body.innerHTML = html;
  return document.body;
};

describe('plain-HTML forms: markup', () => {
  it('field: label linked to the input, required mark, helper linked; error with role=alert and aria-invalid', () => {
    dom(F.field({ label: 'Example name', id: 'ex-name', required: true, helper: 'Example helper' }));
    const input = document.querySelector('#ex-name');
    expect(document.querySelector('label[for="ex-name"]').textContent).toContain('Example name');
    expect(input.getAttribute('aria-describedby')).toBe('ex-name-helper');
    dom(F.field({ label: 'Example name', id: 'ex-err', error: 'Example bad' }));
    expect(document.querySelector('#ex-err').getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('[role="alert"]').textContent).toContain('Example bad');
  });

  it('field inline and fieldGrid add the rds modifiers', () => {
    dom(F.field({ label: 'Example', inline: true }));
    expect(document.querySelector('.rds-field--inline')).not.toBeNull();
    dom(F.fieldGrid([raw(F.input({ id: 'a' })), raw(F.input({ id: 'b' }))], { columns: 3 }));
    expect(document.querySelector('.rds-field-grid.rds-field-grid--3').querySelectorAll('input')).toHaveLength(2);
  });

  it('escapes text: a label with markup is shown as text', () => {
    dom(F.field({ label: '<img src=x onerror=alert(1)>', id: 'esc' }));
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('label').textContent).toContain('<img');
  });

  it('password: type password, toggle button with aria-pressed false', () => {
    dom(F.passwordInput({ label: 'Example password', id: 'pw' }));
    expect(document.querySelector('#pw').type).toBe('password');
    expect(document.querySelector('[data-rds-password-toggle]').getAttribute('aria-pressed')).toBe('false');
  });

  it('otp: six boxes share one name (submits in order); the first has one-time-code', () => {
    dom(F.otpInput({ label: 'Example code', name: 'code' }));
    const boxes = document.querySelectorAll('[data-rds-otp-box]');
    expect(boxes).toHaveLength(6);
    expect([...boxes].every((b) => b.name === 'code')).toBe(true);
    expect(boxes[0].getAttribute('autocomplete')).toBe('one-time-code');
  });

  it('number and date keep their data attributes; date picker has no name', () => {
    dom(F.numberInput({ label: 'Example amount', format: 'vnd', name: 'amt' }));
    const num = document.querySelector('[data-rds-number]');
    expect(num.dataset.locale).toBe('vi-VN');
    expect(num.name).toBe('amt');
    dom(F.dateInput({ label: 'Example day', name: 'day' }));
    expect(document.querySelector('.rds-date__input').name).toBe('day');
    expect(document.querySelector('[data-rds-date-picker]').name).toBe('');
  });

  it('toggle: a checkbox with role=switch, named by its label', () => {
    dom(F.toggle({ label: 'Example notify', id: 'tg', checked: true }));
    const sw = document.querySelector('input[role="switch"]');
    expect(sw.checked).toBe(true);
    expect(sw.id).toBe('tg');
    expect(document.querySelector('label[for="tg"]').textContent).toContain('Example notify');
  });

  it('checkbox and radio group: native inputs, legend, selected radio', () => {
    dom(F.checkbox({ label: 'Example agree', name: 'agree', checked: true, variant: 'selectable' }));
    expect(document.querySelector('.rds-check--selectable input[type="checkbox"]').checked).toBe(true);
    dom(F.radioGroup({ legend: 'Example plan', name: 'plan', value: 'b', items: [{ value: 'a', label: 'Example A' }, { value: 'b', label: 'Example B' }] }));
    expect(document.querySelector('legend').textContent).toBe('Example plan');
    expect(document.querySelector('input[value="b"]').checked).toBe(true);
  });

  it('segmented: role radiogroup with 2 to 5 native radios; throws outside that range', () => {
    dom(F.segmented({ label: 'Example theme', name: 't', value: 'dark', options: [{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }] }));
    expect(document.querySelector('[role="radiogroup"]').getAttribute('aria-label')).toBe('Example theme');
    expect(document.querySelector('input[value="dark"]').checked).toBe(true);
    expect(() => F.segmented({ label: 'x', options: [{ id: 'a', label: 'A' }] })).toThrow();
  });

  it('combobox: input role=combobox, listbox hidden until enhanced', () => {
    dom(F.combobox({ label: 'Example city', id: 'cb', options: [{ id: 'hn', label: 'Example Hanoi' }] }));
    const input = document.querySelector('#cb');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.rds-combobox__popup').hidden).toBe(true);
    expect(document.querySelector('[role="option"]').textContent).toBe('Example Hanoi');
  });

  it('file upload: native file input inside the browse label; copy field read-only', () => {
    dom(F.fileUpload({ label: 'Example files', name: 'docs', accept: '.pdf' }));
    const file = document.querySelector('input[type="file"]');
    expect(file.closest('label.rds-file-upload__browse')).not.toBeNull();
    expect(file.accept).toBe('.pdf');
    dom(F.copyField({ label: 'Example key', value: 'example-123' }));
    expect(document.querySelector('.rds-copy-field__value').readOnly).toBe(true);
  });

  it('form section is details; open only when asked; summary inside the toggle', () => {
    dom(F.formSection({ title: 'Example section', summary: 'Example line', children: '<p>Example body</p>' }));
    const d = document.querySelector('details.rds-form-section');
    expect(d.open).toBe(false);
    expect(d.querySelector('summary .rds-form-section__summary').textContent).toBe('Example line');
    dom(F.formSection({ title: 'Example section', open: true, children: 'x' }));
    expect(document.querySelector('details').open).toBe(true);
  });

  it('form actions: named group with secondary before primary', () => {
    dom(F.formActions({ label: 'Example actions', secondary: raw('<button>Example cancel</button>'), primary: raw('<button>Example save</button>') }));
    const buttons = [...document.querySelectorAll('[role="group"] button')].map((b) => b.textContent);
    expect(buttons).toEqual(['Example cancel', 'Example save']);
  });
});
