import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { HelperText } from './HelperText.js';

describe('HelperText', () => {
  it('renders a paragraph with the helper class and text', () => {
    const { container } = render(<HelperText>Use 8 characters or more</HelperText>);
    const p = container.querySelector('p.rds-helper-text');
    expect(p).not.toBeNull();
    expect(p?.textContent).toBe('Use 8 characters or more');
  });

  it('passes an id for aria-describedby and extra classes', () => {
    const { container } = render(
      <HelperText id="hint-1" className="extra">
        Hint
      </HelperText>,
    );
    const p = container.querySelector('#hint-1');
    expect(p?.className).toBe('rds-helper-text extra');
  });
});
