import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { FieldGrid } from './FieldGrid.js';

describe('FieldGrid', () => {
  it('sets the column count as a modifier class', () => {
    const { container } = render(
      <FieldGrid columns={3}>
        <span>Example one</span>
      </FieldGrid>,
    );
    expect(container.querySelector('.rds-field-grid.rds-field-grid--3')).not.toBeNull();
  });

  it('phoneColumns: two columns on phone only when asked', () => {
    const { container, rerender } = render(<FieldGrid>x</FieldGrid>);
    expect(container.firstChild).not.toHaveClass('rds-field-grid--phone-2');
    rerender(<FieldGrid phoneColumns={2}>x</FieldGrid>);
    expect(container.firstChild).toHaveClass('rds-field-grid--phone-2');
  });
});
