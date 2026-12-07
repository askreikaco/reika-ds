// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { listItem } from '../src/index.js';

const dom = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html;
  return t.content;
};

describe('listItem as="button" (action rows such as Sign out)', () => {
  it('renders a real button with the item hit class and focusable state', () => {
    const frag = dom(listItem({ title: 'Sign out', as: 'button', linkAttrs: { 'data-rds-action': 'sign-out' } }));
    const btn = frag.querySelector('li > button.rds-item__hit');
    expect(btn).not.toBeNull();
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('data-rds-action')).toBe('sign-out');
    expect(btn.querySelector('.rds-item__title').textContent).toBe('Sign out');
    expect(btn.tabIndex).toBe(0);
  });

  it('keeps the row visuals: same main, title and trailing structure as a link row', () => {
    const frag = dom(listItem({ title: 'Sign out', as: 'button', meta: 'Account' }));
    expect(frag.querySelector('.rds-item__hit > .rds-item__main > .rds-item__title')).not.toBeNull();
    expect(frag.querySelector('.rds-item__meta').textContent).toBe('Account');
  });

  it('does not turn into a button without as="button"', () => {
    expect(dom(listItem({ title: 'Plain' })).querySelector('button')).toBeNull();
    expect(dom(listItem({ title: 'Link', href: '#x' })).querySelector('a.rds-item__hit')).not.toBeNull();
  });

  it('keeps the button text escaped', () => {
    const frag = dom(listItem({ title: '<img src=x onerror=alert(1)>', as: 'button' }));
    expect(frag.querySelector('img')).toBeNull();
  });
});
