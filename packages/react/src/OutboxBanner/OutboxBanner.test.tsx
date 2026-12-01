import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OutboxBanner } from './OutboxBanner.js';

describe('OutboxBanner', () => {
  it('renders nothing at zero and the count otherwise', () => {
    const { container, rerender } = render(<OutboxBanner count={0} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<OutboxBanner count={4} action={<button type="button">Example retry</button>} />);
    expect(screen.getByRole('status')).toHaveTextContent('4 changes waiting to send');
    expect(screen.getByRole('button', { name: 'Example retry' })).toBeInTheDocument();
  });
});
