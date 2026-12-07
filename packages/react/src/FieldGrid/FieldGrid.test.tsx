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
});
