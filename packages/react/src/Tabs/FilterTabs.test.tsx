import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { FilterTabs } from './FilterTabs.js';

const items = [
  { id: 'all', label: 'Example all', count: 12 },
  { id: 'open', label: 'Example open' },
];

describe('FilterTabs', () => {
  it('is a named group of buttons; the selected one is pressed', () => {
    render(<FilterTabs label="Example status" items={items} value="open" onChange={() => {}} />);
    const group = screen.getByRole('group', { name: 'Example status' });
    expect(within(group).getByRole('button', { name: 'Example open' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: 'Example all 12' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports the id of the tab that was chosen', () => {
    const onChange = vi.fn();
    render(<FilterTabs label="Example status" items={items} value="open" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example all 12' }));
    expect(onChange).toHaveBeenCalledWith('all');
  });
});
