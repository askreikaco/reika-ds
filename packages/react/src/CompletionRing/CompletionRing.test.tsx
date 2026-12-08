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

  it('badge tone defaults to error; badgeTone adds the matching modifier', () => {
    const { rerender } = render(<CompletionRing name="Example Person" percent={10} badge={3} />);
    expect(screen.getByText('3')).toHaveClass('rds-completion__badge--error');
    rerender(<CompletionRing name="Example Person" percent={10} badge={3} badgeTone="info" />);
    expect(screen.getByText('3')).toHaveClass('rds-completion__badge--info');
    expect(screen.getByText('3')).not.toHaveClass('rds-completion__badge--error');
  });

  it.each(['neutral', 'success'] as const)('badgeTone %s adds its modifier', (tone) => {
    render(<CompletionRing name="Example Person" percent={10} badge={1} badgeTone={tone} />);
    expect(screen.getByText('1')).toHaveClass(`rds-completion__badge--${tone}`);
  });
});
