import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Document, User } from '@carbon/icons-react';
import { AddButton } from './AddButton.js';
import { setViewport } from '../../test/viewport.js';

const three = () => [
  { id: 'lead', label: 'Example lead', icon: User, onClick: vi.fn() },
  { id: 'company', label: 'Example company', onClick: vi.fn() },
  { id: 'contact', label: 'Example contact', icon: Document, onClick: vi.fn() },
];

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
};

afterEach(() => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

describe.each(['desktop', 'phone'] as const)('AddButton on %s', (viewport) => {
  it('nothing this person may add: no button', () => {
    setViewport(viewport);
    const { container } = render(<AddButton options={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('one thing to add: opens it directly, and the name says what', () => {
    setViewport(viewport);
    const [lead] = three();
    render(<AddButton options={[lead]} />);
    const button = screen.getByRole('button', { name: 'Add: Example lead' });
    expect(button).not.toHaveAttribute('aria-haspopup');
    fireEvent.click(button);
    expect(lead.onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  });

  it('a text of its own is the name', () => {
    setViewport(viewport);
    render(<AddButton label="Add example lead" options={[{ id: 'a', label: 'Add example lead', onClick: () => {} }]} />);
    expect(screen.getByRole('button', { name: 'Add example lead' })).toBeInTheDocument();
  });
});

describe('several things to add', () => {
  it('desktop: a menu; choosing calls the option and gives the focus back; Escape closes it', () => {
    setViewport('desktop');
    const options = three();
    render(<AddButton options={options} />);
    const button = screen.getByRole('button', { name: 'Add' });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    fireEvent.click(button);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Example lead', 'Example company', 'Example contact']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Example company' }));
    expect(options[1].onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('phone: a sheet with the list; choosing closes it and calls the option', async () => {
    setViewport('phone');
    const options = three();
    render(<AddButton options={options} />);
    const button = screen.getByRole('button', { name: 'Add' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    button.focus();
    fireEvent.click(button);
    const sheet = screen.getByRole('dialog', { name: 'Add' });
    expect(document.querySelector('.rds-sheet')).toHaveClass('is-visible', 'rds-sheet--bottom');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Example contact' }));
    expect(options[2].onClick).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.rds-sheet')).not.toHaveClass('is-visible');
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('phone: Escape closes the sheet without choosing', () => {
    setViewport('phone');
    const options = three();
    render(<AddButton options={options} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Add' }), { key: 'Escape' });
    expect(document.querySelector('.rds-sheet')).not.toHaveClass('is-visible');
    options.forEach((option) => expect(option.onClick).not.toHaveBeenCalled());
  });
});

describe('phone: out of the way while the list scrolls', () => {
  it('hides on the way down, comes back on the way up and at the top', () => {
    setViewport('phone');
    const { container } = render(<AddButton options={three()} />);
    const float = container.querySelector('.rds-add--float');
    expect(float).not.toHaveClass('rds-add--hidden');
    scrollTo(200);
    expect(float).toHaveClass('rds-add--hidden');
    scrollTo(197);
    expect(float).toHaveClass('rds-add--hidden');
    scrollTo(150);
    expect(float).not.toHaveClass('rds-add--hidden');
    scrollTo(300);
    scrollTo(0);
    expect(float).not.toHaveClass('rds-add--hidden');
  });
});
