import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Menu } from './Menu.js';

const items = [
  { id: 'edit', label: 'Example edit', onSelect: vi.fn() },
  { id: 'copy', label: 'Example copy' },
  { id: 'del', label: 'Example delete', tone: 'danger' as const, divider: true },
];

function setup() {
  return render(
    <>
      <Menu trigger={<button type="button">Example actions</button>} items={items} label="Example menu" />
      <p>Example outside</p>
    </>,
  );
}

const flush = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

describe('Menu keyboard', () => {
  it('opens with aria-expanded and focuses the first item; arrows wrap, Home and End go to the ends', async () => {
    setup();
    const trigger = screen.getByRole('button', { name: 'Example actions' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await flush();
    const first = screen.getByRole('menuitem', { name: 'Example edit' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Example copy' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Example copy' }), { key: 'End' });
    expect(screen.getByRole('menuitem', { name: 'Example delete' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Example delete' }), { key: 'ArrowDown' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'Home' });
    expect(first).toHaveFocus();
  });

  it('Escape closes the menu and returns focus to the trigger', async () => {
    setup();
    const trigger = screen.getByRole('button', { name: 'Example actions' });
    fireEvent.click(trigger);
    await flush();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Example edit' }), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('a choice runs onSelect, closes the menu and returns focus; a pointer down outside closes it', async () => {
    setup();
    const trigger = screen.getByRole('button', { name: 'Example actions' });
    fireEvent.click(trigger);
    await flush();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Example edit' }));
    expect(items[0].onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    await flush();
    fireEvent.pointerDown(screen.getByText('Example outside'));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('Tab closes the menu', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Example actions' }));
    await flush();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Example edit' }), { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('Menu radio and checkbox items', () => {
  const checkItems = [
    { id: 'small', label: 'Example small', type: 'radio' as const, checked: true },
    { id: 'large', label: 'Example large', type: 'radio' as const, checked: false },
    { id: 'wrap', label: 'Example wrap', type: 'checkbox' as const, checked: true },
    { id: 'plain', label: 'Example plain' },
  ];

  it('renders menuitemradio and menuitemcheckbox with aria-checked, and a check mark on each', async () => {
    render(<Menu trigger={<button type="button">Example view</button>} items={checkItems} label="Example view menu" />);
    fireEvent.click(screen.getByRole('button', { name: 'Example view' }));
    await flush();
    expect(screen.getByRole('menuitemradio', { name: 'Example small' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Example large' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menuitemcheckbox', { name: 'Example wrap' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitem', { name: 'Example plain' })).not.toHaveAttribute('aria-checked');
    expect(screen.getByRole('menuitemradio', { name: 'Example small' }).querySelector('.rds-menu__check')).not.toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Example plain' }).querySelector('.rds-menu__check')).toBeNull();
  });

  it('arrow keys move across radio and checkbox items too', async () => {
    render(<Menu trigger={<button type="button">Example view</button>} items={checkItems} label="Example view menu" />);
    fireEvent.click(screen.getByRole('button', { name: 'Example view' }));
    await flush();
    const first = screen.getByRole('menuitemradio', { name: 'Example small' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitemradio', { name: 'Example large' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menuitemradio', { name: 'Example large' }), { key: 'End' });
    expect(screen.getByRole('menuitem', { name: 'Example plain' })).toHaveFocus();
  });
});
