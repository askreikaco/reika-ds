// @vitest-environment jsdom
// File upload (1.0.3): single mode, a remove button per chosen file (aria-label with the name), the role=status line,
// and fileUploadController(wrap) for progress and result. No inline style attribute in the markup.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as F from '../src/index.js';

let ctl;
beforeEach(() => {
  document.body.innerHTML = '';
});
afterEach(() => ctl?.destroy());

const choose = (input, files) => {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
};

describe('fileUpload markup', () => {
  it('multiple by default; multiple: false is single mode (no multiple attribute)', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example files', name: 'docs' }) + F.fileUpload({ label: 'Example file', name: 'one', multiple: false });
    const [many, one] = document.querySelectorAll('[data-rds-file-input]');
    expect(many.hasAttribute('multiple')).toBe(true);
    expect(one.hasAttribute('multiple')).toBe(false);
  });

  it('has a role=status line, a helper with its own id, and no style attribute', () => {
    const html = F.fileUpload({ label: 'Example files', name: 'docs', helper: 'PDF only', id: 'up1' });
    document.body.innerHTML = html;
    expect(document.querySelector('[data-rds-file-status]').getAttribute('role')).toBe('status');
    expect(document.querySelector('[data-rds-file-status]').getAttribute('aria-live')).toBe('polite');
    expect(document.querySelector('#up1-helper').textContent).toBe('PDF only');
    expect(document.querySelector('[data-rds-file-input]').getAttribute('aria-describedby')).toBe('up1-helper');
    expect(html).not.toMatch(/\sstyle=/);
  });
});

describe('fileUpload with JS', () => {
  it('each chosen file has a Remove button labelled with its name; Remove drops it from the list', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example files', name: 'docs' });
    ctl = F.enhanceForms(document);
    const input = document.querySelector('[data-rds-file-input]');
    choose(input, [new File(['x'], 'example.pdf', { type: 'application/pdf' }), new File(['y'], 'b.png', { type: 'image/png' })]);
    const remove = document.querySelector('[aria-label="Remove example.pdf"]');
    expect(remove.textContent).toBe('Remove');
    expect(remove.tagName).toBe('BUTTON');
    remove.click();
    expect(document.querySelector('[data-rds-file-list]').textContent).not.toContain('example.pdf');
    expect(document.querySelector('[data-rds-file-list]').textContent).toContain('b.png');
    expect(document.querySelector('[data-rds-file-status]').textContent).toBe('example.pdf removed');
  });

  it('single mode: a new choice replaces the list', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example file', name: 'one', multiple: false });
    ctl = F.enhanceForms(document);
    const input = document.querySelector('[data-rds-file-input]');
    choose(input, [new File(['x'], 'first.pdf', { type: 'application/pdf' })]);
    choose(input, [new File(['y'], 'second.pdf', { type: 'application/pdf' })]);
    const items = document.querySelectorAll('[data-rds-file-list] li');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('second.pdf');
  });

  it('fileUploadController: progress shows a progress element and the status line; result sets ok or failure', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example files', name: 'docs' });
    ctl = F.enhanceForms(document);
    const wrap = document.querySelector('[data-rds-file-upload]');
    const file = new File(['x'], 'example.pdf', { type: 'application/pdf' });
    choose(wrap.querySelector('[data-rds-file-input]'), [file]);
    const up = F.fileUploadController(wrap);
    up.setProgress(file, 40);
    expect(document.querySelector('[data-rds-file-status]').textContent).toBe('Uploading example.pdf, 40%');
    expect(wrap.querySelector('progress').value).toBe(40);
    up.setResult(file, true);
    expect(document.querySelector('[data-rds-file-status]').textContent).toBe('example.pdf uploaded');
    expect(document.querySelector('[data-rds-file-status]').dataset.state).toBe('done');
    expect(wrap.querySelector('progress')).toBeNull();
    up.setResult('example.pdf', false, 'Example upload failed');
    expect(document.querySelector('[data-rds-file-status]').textContent).toBe('Example upload failed');
    expect(document.querySelector('[data-rds-file-status]').dataset.state).toBe('error');
    expect(wrap.querySelector('.rds-file-upload__item-error').textContent).toBe('Example upload failed');
  });

  it('without enhanceForms the markup still works as a plain file input', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Example files', name: 'docs' });
    const input = document.querySelector('[data-rds-file-input]');
    expect(input.type).toBe('file');
    expect(input.closest('label')).not.toBeNull();
    expect(document.querySelector('[data-rds-file-remove]')).toBeNull();
  });
});

// The picker is reachable by keyboard and screen reader: the input is visually hidden (CSS), not removed or hidden.
describe('plain-HTML picker is keyboard reachable', () => {
  it('the file input sits inside the browse label and is focusable', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Documents', choose: 'Choose files' });
    const input = document.querySelector('[data-rds-file-input]');
    expect(input.closest('label.rds-file-upload__browse')).not.toBeNull();
    expect(input.hasAttribute('hidden')).toBe(false);
    expect(input.disabled).toBe(false);
    expect(input.tabIndex).toBeGreaterThanOrEqual(0);
  });

  it('a disabled upload disables the input, so the label can show its disabled look', () => {
    document.body.innerHTML = F.fileUpload({ label: 'Documents', disabled: true });
    expect(document.querySelector('[data-rds-file-input]').disabled).toBe(true);
  });
});
