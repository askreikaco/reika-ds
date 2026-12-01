import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from './Button.js';

describe('Button', () => {
  it('danger-solid is an alias of danger (the red fill, as Carbon)', () => {
    render(<Button kind="danger-solid">Example</Button>);
    expect(screen.getByRole('button', { name: 'Example' })).toHaveClass('rds-btn--danger');
  });

  it('kind, size, wide and brand become classes; 48px lg is a class, not an inline size', () => {
    render(<Button kind="danger-tertiary" size="lg" wide brand>Example</Button>);
    const b = screen.getByRole('button', { name: 'Example' });
    expect(b).toHaveClass('rds-btn', 'rds-btn--danger-tertiary', 'rds-btn--lg', 'rds-btn--wide', 'rds-btn--brand');
    expect(b.getAttribute('style')).toBeNull();
  });

  it('loading: spinner replaces the icon, aria-busy set, clicks blocked', () => {
    const onClick = vi.fn();
    const Icon = () => <svg data-testid="ic" />;
    render(<Button loading icon={Icon} onClick={onClick}>Example</Button>);
    const b = screen.getByRole('button', { name: 'Example' });
    expect(b).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByTestId('ic')).toBeNull();
    expect(b.querySelector('.rds-btn__spinner')).not.toBeNull();
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('icon-only with a count: aria-label is the label and the badge shows the count', () => {
    const Icon = () => <svg />;
    render(<Button iconOnly label="Example cart" icon={Icon} count={3} />);
    const b = screen.getByRole('button', { name: 'Example cart' });
    expect(b.parentElement?.querySelector('.rds-badge')).toHaveTextContent('3');
  });

  it('idp: logo slot on the left of the label', () => {
    render(<Button idp logo={<img alt="" src="x.png" />}>Continue with Example</Button>);
    const b = screen.getByRole('button', { name: 'Continue with Example' });
    expect(b.firstElementChild).toHaveClass('rds-btn__logo');
  });
});
