import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PersonHeader } from './PersonHeader.js';

describe('PersonHeader', () => {
  it('renders name, joined meta, tags and actions', () => {
    render(
      <PersonHeader
        name="Example Person"
        meta={['Example role', 'Example team', 'Since 02/2022']}
        tags={[
          { label: 'Active', tone: 'good' },
          { label: 'Probation', tone: 'purple' },
        ]}
        actions={<button type="button">Example action</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Example Person' })).toBeInTheDocument();
    expect(screen.getByText('Example role · Example team · Since 02/2022')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Probation')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Example action' })).toBeInTheDocument();
  });

  it('shows initials by default and omits the meta line when empty', () => {
    const { container } = render(<PersonHeader name="Khanh Do" meta={[]} />);
    expect(screen.getByRole('img', { name: 'Khanh Do' })).toHaveTextContent('KD');
    expect(container.querySelector('.rds-person-header__meta')).toBeNull();
    expect(container.querySelector('.rds-person-header__tags')).toBeNull();
  });

  it('back with onClick calls the handler; back with href renders a link', () => {
    const onClick = vi.fn();
    const { unmount } = render(<PersonHeader name="Example" back={{ label: 'Example back', onClick }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example back' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    unmount();
    render(<PersonHeader name="Example" back={{ label: 'Example back', href: '#/x' }} />);
    expect(screen.getByRole('link', { name: 'Example back' })).toHaveAttribute('href', '#/x');
  });
});
