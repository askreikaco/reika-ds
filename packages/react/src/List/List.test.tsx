import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ListRow } from '../ListRow/ListRow.js';
import { List } from './List.js';

describe('List', () => {
  it('is a named list with its rows; without showLabel the name is for screen readers', () => {
    const { container } = render(
      <List label="Example people" meta="2">
        <ListRow title="Person 1" />
        <ListRow title="Person 2" />
      </List>,
    );
    expect(screen.getByRole('list', { name: 'Example people' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(container.querySelector('.rds-list--quiet')).not.toBeNull();
    expect(screen.queryByText('2')).toBeNull();
  });

  it('showLabel writes the name and the meta above the rows', () => {
    render(
      <List label="Example people" showLabel meta="2 of 9">
        <ListRow title="Person 1" />
      </List>,
    );
    expect(screen.getByText('Example people')).toBeInTheDocument();
    expect(screen.getByText('2 of 9')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Example people' })).toBeInTheDocument();
  });

  it('surface card sets its class', () => {
    const { container } = render(<List label="Example" surface="card"><ListRow title="Row" /></List>);
    expect(container.querySelector('.rds-list')).toHaveClass('rds-list--card');
  });
});
