import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OfflineBanner } from './OfflineBanner.js';

describe('OfflineBanner', () => {
  it('renders nothing while online', () => {
    const { container } = render(<OfflineBanner offline={false} title="Example offline" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the title as a status message while offline', () => {
    render(<OfflineBanner offline title="Example offline" />);
    expect(screen.getByRole('status')).toHaveTextContent('Example offline');
  });
});
