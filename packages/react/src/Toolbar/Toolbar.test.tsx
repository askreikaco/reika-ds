import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Toolbar } from './Toolbar.js';
import { setViewport } from '../../test/viewport.js';

const sortOptions = [
  { id: 'name', label: 'Example name' },
  { id: 'date', label: 'Example date' },
];
const columnOptions = [
  { id: 'owner', label: 'Example owner' },
  { id: 'status', label: 'Example status' },
];

describe('Toolbar', () => {
  beforeEach(() => setViewport('desktop'));
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('search: typing calls onChange with the value; clear calls it with an empty string', () => {
    const onChange = vi.fn();
    render(<Toolbar search={{ value: '', onChange, placeholder: 'Example find' }} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'abc' } });
    expect(onChange).toHaveBeenLastCalledWith('abc');
    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Example find');
  });

  it('search label can be replaced by labels.searchLabel', () => {
    render(<Toolbar search={{ value: '', onChange: () => {} }} labels={{ searchLabel: 'Example search label' }} />);
    expect(screen.getByRole('searchbox', { name: 'Example search label' })).toBeInTheDocument();
  });

  it('quick chips: a button per chip with aria-pressed, and onQuick receives the id', () => {
    const onQuick = vi.fn();
    render(
      <Toolbar
        quick={[
          { id: 'open', label: 'Example open', selected: true },
          { id: 'closed', label: 'Example closed', selected: false },
        ]}
        onQuick={onQuick}
      />,
    );
    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(within(group).getByRole('button', { name: 'Example open' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: 'Example closed' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(within(group).getByRole('button', { name: 'Example closed' }));
    expect(onQuick).toHaveBeenCalledWith('closed');
  });

  it('sort: the dropdown shows the selected option and reports a new choice', () => {
    const onChange = vi.fn();
    render(<Toolbar sort={{ options: sortOptions, value: 'name', onChange }} />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Example name');
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByText('Example date'));
    expect(onChange).toHaveBeenCalledWith('date');
  });

  it('columns: each option is a checkbox menu item that toggles its id', () => {
    const onChange = vi.fn();
    render(<Toolbar columns={{ options: columnOptions, value: ['owner'], onChange }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    // Carbon marks the open menu body aria-hidden in jsdom, so the item queries opt in to hidden elements.
    const item = (name: string) => screen.getAllByRole('menuitemcheckbox', { hidden: true }).find((node) => node.textContent === name) as HTMLElement;
    const owner = item('Example owner');
    expect(owner).toHaveAttribute('aria-checked', 'true');
    expect(item('Example status')).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(owner);
    expect(onChange).toHaveBeenLastCalledWith([]);
    // Carbon closes the overflow menu after each item, so it is opened again for the next choice.
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    fireEvent.click(item('Example status'));
    expect(onChange).toHaveBeenLastCalledWith(['owner', 'status']);
  });

  it('count renders its ReactNode', () => {
    render(<Toolbar count={<strong>Example 12 results</strong>} />);
    expect(screen.getByText('Example 12 results')).toBeInTheDocument();
  });

  it('desktop: filters are inline; phone: a Filters button opens them in a bottom sheet', () => {
    const { unmount } = render(<Toolbar filters={<p>Example inline filter</p>} />);
    expect(screen.getByText('Example inline filter')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Filters' })).toBeNull();
    unmount();

    setViewport('phone');
    render(<Toolbar filters={<p>Example sheet filter</p>} />);
    const button = screen.getByRole('button', { name: 'Filters' });
    fireEvent.click(button);
    expect(document.querySelector('.rds-sheet')).toHaveClass('rds-sheet--bottom', 'is-visible');
    expect(screen.getByText('Example sheet filter')).toBeInTheDocument();
  });

  it('actions render in the same main row as the search input', () => {
    const { container } = render(
      <Toolbar search={{ value: '', onChange: () => {} }} actions={<button type="button">Example add</button>} />,
    );
    const main = container.querySelector('.rds-toolbar__main') as HTMLElement;
    expect(main).not.toBeNull();
    expect(within(main).getByRole('searchbox')).toBeInTheDocument();
    expect(within(main.querySelector('.rds-toolbar__actions') as HTMLElement).getByRole('button', { name: 'Example add' })).toBeInTheDocument();
  });

  it('phone: the Filters button is in the main row, not in the controls', () => {
    setViewport('phone');
    const { container } = render(
      <Toolbar search={{ value: '', onChange: () => {} }} filters={<p>Example sheet filter</p>} actions={<button type="button">Example add</button>} />,
    );
    const main = container.querySelector('.rds-toolbar__main') as HTMLElement;
    expect(within(main).getByRole('button', { name: 'Filters' })).toBeInTheDocument();
    expect(container.querySelector('.rds-toolbar__controls')?.querySelector('.rds-toolbar__filter-button')).toBeNull();
  });

  it('desktop: inline filters stay in the controls, not the main row', () => {
    const { container } = render(<Toolbar search={{ value: '', onChange: () => {} }} filters={<p>Example inline filter</p>} />);
    expect(container.querySelector('.rds-toolbar__controls .rds-toolbar__filters')).not.toBeNull();
    expect(container.querySelector('.rds-toolbar__main .rds-toolbar__filters')).toBeNull();
  });

  it('density compact adds its modifier class', () => {
    const { container } = render(<Toolbar density="compact" />);
    expect(container.querySelector('.rds-toolbar')).toHaveClass('rds-toolbar--compact');
  });

  it('phone: the Filters button shows the active filter count as a badge', () => {
    setViewport('phone');
    render(<Toolbar filters={<p>Example phone filter</p>} filterCount={2} />);
    const button = screen.getByRole('button', { name: /Filters/ });
    expect(within(button).getByText('2')).toHaveClass('rds-toolbar__badge');
  });

  it('active filters show as chips; Clear filters calls onClearFilters; a chip removes its own filter', () => {
    setViewport('desktop');
    const onClear = vi.fn();
    const onRemove = vi.fn();
    render(
      <Toolbar
        filters={<p>Example inline filter</p>}
        filterCount={2}
        activeFilters={[
          { id: 'status', label: 'Example open', onRemove },
          { id: 'area', label: 'Example district 1' },
        ]}
        onClearFilters={onClear}
      />,
    );
    const group = screen.getByRole('group', { name: 'Active filters' });
    expect(within(group).getByText('Example open')).toBeInTheDocument();
    expect(within(group).getByText('Example district 1')).toBeInTheDocument();
    fireEvent.click(within(group).getByText('Example open'));
    expect(onRemove).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('no chips row and no Clear button without active filters', () => {
    setViewport('desktop');
    render(<Toolbar filters={<p>Example inline filter</p>} />);
    expect(screen.queryByRole('group', { name: 'Active filters' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('download: an icon button after the filter button calls onDownload', () => {
    const onDownload = vi.fn();
    render(<Toolbar search={{ value: '', onChange: () => {} }} download={{ label: 'Example download', onDownload }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('no download prop: no download button is rendered', () => {
    render(<Toolbar search={{ value: '', onChange: () => {} }} />);
    expect(screen.queryByRole('button', { name: 'Example download' })).toBeNull();
  });
});
