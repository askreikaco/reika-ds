import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ListRow } from './ListRow.js';

const TestLeading = () => <svg data-testid="row-leading" />;
const TestLink = ({ href, className, children }: { href?: string; className?: string; children?: ReactNode }) => (
  <a data-testid="test-link" href={href} className={className}>
    {children}
  </a>
);

// ListRow renders li elements, so every test puts it in a ul.
const inList = (node: React.ReactNode) => <ul>{node}</ul>;

describe('ListRow', () => {
  it('minimal props: title only, not interactive', () => {
    const { container } = render(inList(<ListRow title="Example row" />));
    expect(screen.getByText('Example row')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('.rds-list-row__meta')).toBeNull();
    expect(container.querySelector('.rds-list-row__badge')).toBeNull();
    expect(container.querySelector('.rds-list-row__end')).toBeNull();
    expect(container.querySelector('.rds-list-row__chevron')).toBeNull();
    expect(container.querySelector('.rds-list-row__leading')).toBeNull();
  });

  it('renders no leading element when no leading content is given', () => {
    const { container } = render(inList(<ListRow title="Example row" meta="Example meta" />));
    expect(container.querySelector('.rds-list-row__leading')).toBeNull();
    expect(container.querySelector('.rds-list-row__body')?.firstElementChild?.className).toBe('rds-list-row__main');
  });

  it('every prop: leading, meta, badge, end, chevron and error icon are present', () => {
    const { container } = render(
      inList(
        <ListRow
          title="Example row"
          leading={<TestLeading />}
          meta="Example meta"
          badge={<span>Example badge</span>}
          end={<span>Example end</span>}
          chevron
          error
          onClick={() => {}}
        />,
      ),
    );
    expect(screen.getByTestId('row-leading')).toBeInTheDocument();
    expect(screen.getByText('Example meta')).toBeInTheDocument();
    expect(screen.getByText('Example badge')).toBeInTheDocument();
    expect(screen.getByText('Example end')).toBeInTheDocument();
    expect(container.querySelector('.rds-list-row__chevron')).not.toBeNull();
    expect(container.querySelector('.rds-list-row__error-icon')).not.toBeNull();
  });

  it('onClick makes the row a button named by its title; the handler runs', () => {
    const onClick = vi.fn();
    render(inList(<ListRow title="Example row" onClick={onClick} />));
    fireEvent.click(screen.getByRole('button', { name: 'Example row' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('href makes the row a link named by its title', () => {
    render(inList(<ListRow title="Example row" href="#example" />));
    expect(screen.getByRole('link', { name: 'Example row' })).toHaveAttribute('href', '#example');
  });

  it('disabled interactive row: button is disabled, link is not rendered', () => {
    const { container, unmount } = render(inList(<ListRow title="Example row" onClick={() => {}} disabled />));
    expect(screen.getByRole('button', { name: 'Example row' })).toBeDisabled();
    unmount();
    render(inList(<ListRow title="Example other" href="#example" disabled />));
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('[aria-disabled="true"]')).toBeNull();
  });

  it('disabled non-interactive row is marked aria-disabled', () => {
    const { container } = render(inList(<ListRow title="Example row" disabled />));
    expect(container.querySelector('li')).toHaveAttribute('aria-disabled', 'true');
  });

  it.each<['default' | 'compact']>([['default'], ['compact']])('density %s sets its modifier class', (density) => {
    const { container, unmount } = render(inList(<ListRow title="Example row" density={density} />));
    expect(container.querySelector('li')).toHaveClass(`rds-list-row--${density}`);
    unmount();
  });

  it('muted sets the muted modifier', () => {
    const { container } = render(inList(<ListRow title="Example row" muted />));
    expect(container.querySelector('li')).toHaveClass('rds-list-row--muted');
  });

  it('every interactive row has an accessible name', () => {
    render(
      inList(
        <>
          <ListRow title="Example button row" onClick={() => {}} />
          <ListRow title="Example link row" href="#example" />
        </>,
      ),
    );
    expect(screen.getByRole('button', { name: 'Example button row' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Example link row' })).toBeInTheDocument();
  });

  it('choices are two buttons named with the row, and the row itself is no link', () => {
    const approve = vi.fn();
    const refuse = vi.fn();
    render(
      inList(
        <ListRow
          title="Person 1"
          href="#example"
          choices={[
            { label: 'Approve', onClick: approve },
            { label: 'Refuse', onClick: refuse, disabled: true },
          ]}
        />,
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve: Person 1' }));
    expect(approve).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Refuse: Person 1' })).toBeDisabled();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('links stand beside the row: the row is pressed for itself, each link is its own', () => {
    const open = vi.fn();
    const Icon = () => <svg aria-hidden="true" />;
    const links = [
      { icon: Icon, label: 'Write to a@example.com', href: 'mailto:a@example.com' },
      { icon: Icon, label: 'Call 0900 000 001', href: 'tel:0900000001' },
    ];
    const { rerender } = render(inList(<ListRow title="Person 1" onClick={open} links={links} />));
    const row = screen.getByRole('button', { name: 'Person 1' });
    fireEvent.click(row);
    expect(open).toHaveBeenCalledTimes(1);
    const call = screen.getByRole('link', { name: 'Call 0900 000 001' });
    expect(call).toHaveAttribute('href', 'tel:0900000001');
    expect(row).not.toContainElement(call);
    rerender(inList(<ListRow title="Person 1" href="#example" links={links} />));
    expect(screen.getByRole('link', { name: 'Person 1' })).not.toContainElement(screen.getByRole('link', { name: 'Call 0900 000 001' }));
    rerender(inList(<ListRow title="Person 1" onClick={open} links={[]} />));
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('linkAs renders the given element with href and children', () => {
    render(inList(<ListRow title="Example row" href="#example" linkAs={TestLink} />));
    const link = screen.getByTestId('test-link');
    expect(link).toHaveAttribute('href', '#example');
    expect(link).toHaveClass('rds-list-row__hit');
    expect(link).toHaveTextContent('Example row');
  });

  it('without linkAs the href row is a plain anchor', () => {
    const { container } = render(inList(<ListRow title="Example row" href="#example" />));
    const link = container.querySelector('a.rds-list-row__hit');
    expect(link).not.toBeNull();
    expect(link?.tagName).toBe('A');
    expect(screen.queryByTestId('test-link')).toBeNull();
  });

  it('onClick mode ignores linkAs and stays a button', () => {
    const onClick = vi.fn();
    render(inList(<ListRow title="Example row" onClick={onClick} linkAs={TestLink} />));
    expect(screen.queryByTestId('test-link')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Example row' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('ListRow selectable: the checkbox is the selection control', () => {
  it('the checkbox carries the checked state; the row has no aria-selected (not a listbox option)', () => {
    const { container } = render(
      <ul>
        <ListRow title="Example row" selectable selected selectLabel="Select example" onSelectChange={() => {}} />
      </ul>,
    );
    expect(screen.getByRole('checkbox', { name: 'Select example' })).toBeChecked();
    expect(container.querySelector('[aria-selected]')).toBeNull();
    expect(container.querySelector('[role="option"]')).toBeNull();
  });
});

describe('ListRow selectable form fields (1.0.2)', () => {
  it('the checkbox carries name, value and checked', () => {
    const { container } = render(inList(<ListRow title="Example row" selectable selected selectName="ids[]" selectValue="42" />));
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input.name).toBe('ids[]');
    expect(input.value).toBe('42');
    expect(input.checked).toBe(true);
  });

  it('truncate: tags and meta share the second line, amount and date sit at the right', () => {
    const { container } = render(
      <ul>
        <ListRow truncate title="Example long title" tags={<span>Example tag</span>} meta="Example meta" end="12 M" endMeta="25 Dec" />
      </ul>,
    );
    expect(container.querySelector('.rds-list-row')).toHaveClass('rds-list-row--truncate');
    expect(container.querySelector('.rds-list-row__title')).toHaveAttribute('title', 'Example long title');
    expect(container.querySelector('.rds-list-row__second')).toHaveTextContent('Example tagExample meta');
    expect(container.querySelector('.rds-list-row__side')).toHaveTextContent('12 M25 Dec');
  });
});
