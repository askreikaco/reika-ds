import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthenticatorPictogram, EmailCodePictogram, PasskeyPictogram } from './Pictogram.js';

describe('Pictogram', () => {
  it('is decorative by default (aria-hidden, 64 viewBox)', () => {
    const { container } = render(<PasskeyPictogram />);
    const svg = container.querySelector('svg') as SVGElement;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('viewBox', '0 0 64 64');
    expect(svg).toHaveClass('rds-pictogram');
  });

  it('with label it is a named image', () => {
    render(<AuthenticatorPictogram label="Example authenticator" />);
    expect(screen.getByRole('img', { name: 'Example authenticator' })).toBeInTheDocument();
  });

  it('each pictogram draws its own shapes and uses only class-based colour', () => {
    const { container: a } = render(<PasskeyPictogram />);
    const { container: b } = render(<EmailCodePictogram />);
    expect(a.querySelectorAll('.rds-pictogram__fg').length).toBeGreaterThan(1);
    expect(b.querySelector('.rds-pictogram__line')).not.toBeNull();
    for (const el of [...a.querySelectorAll('svg *'), ...b.querySelectorAll('svg *')]) {
      expect(el.getAttribute('fill')).toBeNull();
      expect(el.getAttribute('stroke')).toBeNull();
    }
  });
});
