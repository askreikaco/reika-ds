import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Flag } from '@carbon/icons-react';
import { IconSquare } from './IconSquare.js';

describe('IconSquare', () => {
  it('minimal props: the tone, md size, a 20px icon, hidden from screen readers', () => {
    const { container } = render(<IconSquare icon={Flag} tone={2} />);
    const square = container.firstElementChild;
    expect(square).toHaveClass('rds-icon-square', 'rds-icon-square--md', 'rds-icon-square--2');
    expect(square).toHaveAttribute('aria-hidden', 'true');
    expect(square?.querySelector('svg')).toHaveAttribute('width', '20');
  });

  it('sm has a 16px icon', () => {
    const { container } = render(<IconSquare icon={Flag} tone={8} size="sm" />);
    expect(container.firstElementChild).toHaveClass('rds-icon-square--sm', 'rds-icon-square--8');
    expect(container.querySelector('svg')).toHaveAttribute('width', '16');
  });
});
