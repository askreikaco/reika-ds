import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { FormActions } from './FormActions.js';

describe('FormActions', () => {
  it('a named group with the secondary action before the primary one in the DOM', () => {
    render(<FormActions label="Example actions" secondary={<button type="button">Example cancel</button>} primary={<button type="button">Example save</button>} />);
    const group = screen.getByRole('group', { name: 'Example actions' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Example cancel', 'Example save']);
  });
});
