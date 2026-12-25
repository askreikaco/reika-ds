import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Amount } from './Amount.js';

describe('Amount', () => {
  it('shows the full amount', () => {
    const { container } = render(<Amount value={10_500_000} />);
    expect(container).toHaveTextContent('10,500,000 ₫');
  });

  it('short: the short form is for the eye, the full amount for screen readers and the tooltip', () => {
    render(<Amount value={10_500_000} short signed />);
    expect(screen.getByText('+10.5M')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('+10,500,000 ₫')).toHaveClass('cds--visually-hidden');
    expect(screen.getByTitle(/\+10,500,000/)).toBeInTheDocument();
  });

  it('another currency keeps its code', () => {
    render(<Amount value={1_240_000} currency="USD" short />);
    expect(screen.getByText('1.2M USD')).toBeInTheDocument();
    expect(screen.getByTitle('1,240,000 USD')).toBeInTheDocument();
  });

  it('null: a dash, or the text of the page', () => {
    const { rerender, container } = render(<Amount value={null} />);
    expect(container).toHaveTextContent('—');
    rerender(<Amount value={null} empty="Example ask the owner" />);
    expect(container).toHaveTextContent('Example ask the owner');
  });
});
