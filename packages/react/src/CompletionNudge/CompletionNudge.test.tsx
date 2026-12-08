import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CompletionNudge } from './CompletionNudge.js';

describe('CompletionNudge', () => {
  it('shows the bar, the percent, the next steps as links and one action', () => {
    render(
      <CompletionNudge
        title="Example profile"
        percent={40}
        steps={[{ label: 'Example step one', href: '/example/one' }]}
        action={{ label: 'Example continue', href: '/example/continue' }}
      />,
    );
    expect(screen.getByRole('progressbar', { name: 'Example profile' })).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Example step one' })).toHaveAttribute('href', '/example/one');
    expect(screen.getByRole('link', { name: 'Example continue' })).toHaveAttribute('href', '/example/continue');
  });

  it('without steps or action: no list and no action link', () => {
    const { container } = render(<CompletionNudge title="Example bare" percent={100} steps={[]} />);
    expect(container.querySelector('.rds-nudge__steps')).toBeNull();
    expect(container.querySelector('.rds-nudge__cta')).toBeNull();
  });

  it('compact: one line with the percent and an inline action, no bar and no steps', () => {
    const { container } = render(
      <CompletionNudge
        title="Example profile"
        percent={40}
        steps={[{ label: 'Example step one', href: '/example/one' }]}
        action={{ label: 'Example continue', href: '/example/continue' }}
        compact
      />,
    );
    expect(container.querySelector('.rds-nudge--compact')).not.toBeNull();
    expect(container.querySelector('.rds-nudge__line')).toHaveTextContent('Example profile 40% complete');
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Example step one' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Example continue' })).toHaveAttribute('href', '/example/continue');
  });
});
