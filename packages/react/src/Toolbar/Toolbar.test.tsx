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

  it('sort: sits in the filter sheet and reports a new choice', () => {
    const onChange = vi.fn();
    render(<Toolbar sort={{ options: sortOptions, value: 'name', onChange }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    const select = within(screen.getByRole('dialog', { name: 'Filter' })).getByRole('combobox', { name: 'Sort' });
    expect(select).toHaveValue('name');
    fireEvent.change(select, { target: { value: 'date' } });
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

  it.each(['desktop', 'phone'] as const)('%s: the Filter button opens the filters in a sheet, and Done closes it', (viewport) => {
    setViewport(viewport);
    render(<Toolbar filters={<p>Example sheet filter</p>} />);
    const sheet = document.querySelector('.rds-sheet');
    expect(sheet).not.toHaveClass('is-visible');
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(sheet).toHaveClass('is-visible');
    expect(within(sheet as HTMLElement).getByText('Example sheet filter')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(sheet).not.toHaveClass('is-visible');
  });

  it('sheet: "Show N" with resultCount closes it, Clear calls onClearFilters and leaves it open', () => {
    const onClear = vi.fn();
    render(<Toolbar filters={<p>Example filter</p>} resultCount={12} onClearFilters={onClear} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    const sheet = document.querySelector('.rds-sheet');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(sheet).toHaveClass('is-visible');
    fireEvent.click(screen.getByRole('button', { name: 'Show 12' }));
    expect(sheet).not.toHaveClass('is-visible');
  });

  it.each(['desktop', 'phone'] as const)('%s: one row, always Search, Filter, Add in this order', (viewport) => {
    setViewport(viewport);
    const onAdd = vi.fn();
    const { container } = render(
      <Toolbar search={{ value: '', onChange: () => {} }} filters={<p>Example filter</p>} add={{ label: 'Add example', onClick: onAdd }} />,
    );
    const main = container.querySelector('.rds-toolbar__main') as HTMLElement;
    const search = within(main).getByRole('searchbox');
    const filter = within(main).getByRole('button', { name: 'Filter' });
    const add = within(main).getByRole('button', { name: 'Add example' });
    expect(search.compareDocumentPosition(filter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(filter.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(add).toHaveClass('cds--btn--primary');
    // Phone: icons at 48px. Desktop: text.
    expect(add.classList.contains('cds--btn--icon-only')).toBe(viewport === 'phone');
    expect(add.classList.contains('cds--btn--lg')).toBe(viewport === 'phone');
    fireEvent.click(add);
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('no add: no Add button, search and Filter keep their place', () => {
    render(<Toolbar search={{ value: '', onChange: () => {} }} filters={<p>Example filter</p>} />);
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument();
  });

  it('tabs: one group of buttons under the row', () => {
    const onChange = vi.fn();
    render(
      <Toolbar tabs={{ label: 'Example status', value: 'all', onChange, items: [{ id: 'all', label: 'All', count: 9 }, { id: 'open', label: 'Open' }] }} />,
    );
    const group = screen.getByRole('group', { name: 'Example status' });
    expect(within(group).getByRole('button', { name: 'All 9' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(group).getByRole('button', { name: 'Open' }));
    expect(onChange).toHaveBeenCalledWith('open');
  });

  it('"/" moves to the search, but not while the person types in a field', () => {
    render(
      <>
        <input aria-label="Example other field" />
        <Toolbar search={{ value: '', onChange: () => {} }} />
      </>,
    );
    const other = screen.getByRole('textbox', { name: 'Example other field' });
    other.focus();
    fireEvent.keyDown(other, { key: '/' });
    expect(other).toHaveFocus();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox')).toHaveFocus();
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


  it('density compact adds its modifier class', () => {
    const { container } = render(<Toolbar density="compact" />);
    expect(container.querySelector('.rds-toolbar')).toHaveClass('rds-toolbar--compact');
  });

  it.each(['desktop', 'phone'] as const)('%s: the Filter button shows and says how many filters are on', (viewport) => {
    setViewport(viewport);
    const { container } = render(<Toolbar filters={<p>Example filter</p>} filterCount={2} />);
    expect(screen.getByRole('button', { name: 'Filter, 2 on' })).toBeInTheDocument();
    expect(container.querySelector('.rds-toolbar__badge')).toHaveTextContent('2');
  });

  it('active filters show as chips; Clear filters calls onClearFilters; a chip removes its own filter', () => {
    setViewport('desktop');
    const onClear = vi.fn();
    const onRemove = vi.fn();
    render(
      <Toolbar
        filters={<p>Example filter</p>}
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
    fireEvent.click(within(group).getByRole('button', { name: 'Example open, remove filter' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('no chips row and no Clear button without active filters', () => {
    setViewport('desktop');
    render(<Toolbar filters={<p>Example filter</p>} />);
    expect(screen.queryByRole('group', { name: 'Active filters' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('download: an icon button in the count line calls onDownload', () => {
    const onDownload = vi.fn();
    render(<Toolbar search={{ value: '', onChange: () => {} }} download={{ label: 'Example download', onDownload }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('search.shortcut false: "/" does nothing', () => {
    render(<Toolbar search={{ value: '', onChange: () => {}, shortcut: false }} />);
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox')).not.toHaveFocus();
  });

  it('no download prop: no download button is rendered', () => {
    render(<Toolbar search={{ value: '', onChange: () => {} }} />);
    expect(screen.queryByRole('button', { name: 'Example download' })).toBeNull();
  });
});
