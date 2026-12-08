import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CompletionRing, completionPercent } from './CompletionRing.js';

describe('CompletionRing', () => {
  it('percent clamps to 0..100 and rounds', () => {
    expect(completionPercent(-5)).toBe(0);
    expect(completionPercent(140)).toBe(100);
    expect(completionPercent(59.6)).toBe(60);
    expect(completionPercent(Number.NaN)).toBe(0);
  });

  it('labels the avatar with the name and the percent, and draws the value arc', () => {
    const { container } = render(<CompletionRing name="Example Person" percent={60} />);
    expect(screen.getByRole('img', { name: 'Example Person, 60%' })).toBeInTheDocument();
    expect(container.querySelector('.rds-completion__value')).toHaveAttribute('stroke-dasharray', '60 100');
  });

  it('badge slot renders next to the avatar', () => {
    render(<CompletionRing name="Example Person" percent={10} badge={3} />);
    expect(screen.getByText('3')).toHaveClass('rds-completion__badge');
  });
});
