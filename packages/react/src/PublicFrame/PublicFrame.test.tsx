import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthCard, PublicFrame } from './PublicFrame.js';
import { SkipLink } from '../SkipLink/SkipLink.js';
import { RecordHeader } from '../RecordHeader/RecordHeader.js';

describe('PublicFrame and AuthCard', () => {
  it('skip link to main, a g100 top bar with the brand slot, the card in main and the footer', () => {
    const { container } = render(
      <PublicFrame brand={<img src="reika-logo-dark.png" alt="REIKA" />} footer="Example footer">
        <AuthCard title="Example sign in" logo={<img src="reika-logo-light.png" alt="" />}>
          <p>Example form</p>
        </AuthCard>
      </PublicFrame>,
    );
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(container.querySelector('.cds--g100 .rk-public-bar')).not.toBeNull();
    expect(container.querySelector('.rk-public-bar img')).toHaveAttribute('src', 'reika-logo-dark.png');
    expect(container.querySelector('main#main .rk-public-card h1')).toHaveTextContent('Example sign in');
    expect(screen.getByText('Example footer')).toBeInTheDocument();
  });

  it('SkipLink takes its target and label', () => {
    render(<SkipLink href="#content">Example skip</SkipLink>);
    expect(screen.getByRole('link', { name: 'Example skip' })).toHaveAttribute('href', '#content');
  });
});

describe('RecordHeader', () => {
  it('back link, title with an external link in a new tab, tags and actions', () => {
    render(
      <RecordHeader
        title="Example record"
        back={{ label: 'Example listings', href: '/listings' }}
        tags={<span>Example tag</span>}
        external={{ label: 'Example source', href: 'https://example.com/1' }}
        actions={<button type="button">Example edit</button>}
      />,
    );
    expect(screen.getByRole('link', { name: 'Example listings' })).toHaveAttribute('href', '/listings');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Example record');
    const ext = screen.getByRole('link', { name: /Example source/ });
    expect(ext).toHaveAttribute('target', '_blank');
    expect(ext).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Example tag')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Example edit' })).toBeInTheDocument();
  });
});
