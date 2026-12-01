import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Settings } from '@carbon/icons-react';
import { AccountCard, MoreRow, MoreSection, SignOutRow, initialsOf } from './MoreList.js';

describe('initialsOf', () => {
  it('uses first and last word, or the first two letters of one word', () => {
    expect(initialsOf('Example Person')).toBe('EP');
    expect(initialsOf('Example Middle Person')).toBe('EP');
    expect(initialsOf('single')).toBe('SI');
    expect(initialsOf('')).toBe('');
  });
});

describe('AccountCard', () => {
  it('shows the name, email with role, and links to the account page', () => {
    render(<AccountCard name="Example Person" email="person@example.test" roleLabel="Owner" href="/account" />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/account');
    expect(within(link).getByText('Example Person')).toBeInTheDocument();
    expect(within(link).getByText('person@example.test · Owner')).toBeInTheDocument();
    expect(within(link).getByText('EP', { selector: '[aria-hidden="true"]' })).toBeInTheDocument();
  });
});

describe('MoreSection and MoreRow', () => {
  it('section names its region by the label', () => {
    render(
      <MoreSection label="Example section">
        <MoreRow label="Example row" href="/row" />
      </MoreSection>,
    );
    expect(screen.getByRole('region', { name: 'Example section' })).toBeInTheDocument();
  });

  it('href is a link with the icon, meta and a chevron', () => {
    const { container } = render(<MoreRow icon={Settings} label="Example row" meta="Example meta" href="/row" />);
    const link = screen.getByRole('link', { name: /Example row/ });
    expect(link).toHaveAttribute('href', '/row');
    expect(link).toHaveTextContent('Example meta');
    expect(container.querySelector('.rds-more__tile svg')).not.toBeNull();
  });

  it('onClick without href is a button that calls the handler', () => {
    const onClick = vi.fn();
    render(<MoreRow label="Example action" onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example action' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('badge shows only a positive count', () => {
    const { rerender } = render(<MoreRow label="Example row" href="/row" badge={0} />);
    expect(screen.getByRole('link')).not.toHaveTextContent('0');
    rerender(<MoreRow label="Example row" href="/row" badge={3} />);
    expect(screen.getByRole('link')).toHaveTextContent('3');
  });

  it('disabled is inert with aria-disabled and the disabled tag', () => {
    render(<MoreRow label="Example row" href="/row" disabled disabledLabel="Example soon" />);
    expect(screen.queryByRole('link')).toBeNull();
    const row = screen.getByText('Example row').closest('[aria-disabled]');
    expect(row).toHaveAttribute('aria-disabled', 'true');
    expect(row).toHaveTextContent('Example soon');
  });
});

describe('SignOutRow', () => {
  it('without confirm, the click signs out at once', () => {
    const onSignOut = vi.fn();
    render(<SignOutRow label="Example sign out" onSignOut={onSignOut} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example sign out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('with confirm, a danger modal asks first and the confirm button signs out', () => {
    const onSignOut = vi.fn();
    render(
      <SignOutRow
        label="Example sign out"
        onSignOut={onSignOut}
        confirm={{ title: 'Example title', body: 'Example body', confirmLabel: 'Example yes', cancelLabel: 'Example no' }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Example sign out' }));
    expect(onSignOut).not.toHaveBeenCalled();
    expect(screen.getByText('Example body')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Example yes' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('cancel closes the modal without signing out', () => {
    const onSignOut = vi.fn();
    render(
      <SignOutRow
        label="Example sign out"
        onSignOut={onSignOut}
        confirm={{ title: 'Example title', body: 'Example body', confirmLabel: 'Example yes', cancelLabel: 'Example no' }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Example sign out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Example no' }));
    expect(onSignOut).not.toHaveBeenCalled();
    expect(screen.queryByText('Example body')).toBeNull();
  });
});
