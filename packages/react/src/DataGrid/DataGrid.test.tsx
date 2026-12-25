import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DataGrid, type DataGridColumn, type DataGridProps } from './DataGrid.js';
import { setViewport } from '../../test/viewport.js';

interface Row {
  id: string;
  name: string;
  amount: string;
  state: string;
}
const make = (count: number): Row[] =>
  Array.from({ length: count }, (_, at) => ({ id: `r${at + 1}`, name: `Example ${at + 1}`, amount: String((at + 1) * 100), state: 'open' }));
const columns: DataGridColumn<Row>[] = [
  { key: 'no', header: 'Example no.', width: 6, sortable: true, cell: (row) => <a href={`#${row.id}`}>{row.id}</a> },
  { key: 'name', header: 'Example name', width: 12, cell: (row) => row.name, title: (row) => row.name, edit: { kind: 'text', value: (row) => row.name } },
  {
    key: 'amount',
    header: 'Example amount',
    width: 8,
    numeric: true,
    sortable: true,
    cell: (row) => row.amount,
    edit: { kind: 'number', value: (row) => row.amount, can: (row) => row.id !== 'r2' },
  },
  {
    key: 'state',
    header: 'Example state',
    width: 8,
    cell: (row) => row.state,
    edit: { kind: 'select', value: (row) => row.state, options: [{ id: 'open', label: 'Open' }, { id: 'done', label: 'Done' }] },
  },
];
const rowId = (row: Row) => row.id;

function Sheet({ count = 5, save, ...rest }: { count?: number; save?: DataGridProps<Row>['onEdit'] } & Partial<DataGridProps<Row>>) {
  const [rows, setRows] = useState(() => make(count));
  return (
    <DataGrid
      label="Example sheet"
      rows={rows}
      rowId={rowId}
      columns={columns}
      phoneRow={(row) => ({ title: row.name, end: row.amount })}
      onEdit={
        save ??
        ((row, key, value) => {
          setRows((all) => all.map((item) => (item.id === row.id ? { ...item, [key]: value } : item)));
          return null;
        })
      }
      {...rest}
    />
  );
}
const cell = (name: string) => screen.getByRole('gridcell', { name });
const key = (name: string, more = {}) => fireEvent.keyDown(document.activeElement!, { key: name, ...more });

describe('DataGrid', () => {
  beforeEach(() => setViewport('desktop'));

  it('names the table, counts all rows and draws only the first ones', () => {
    render(<Sheet count={860} total={{ no: 'Total', amount: '9,999' }} />);
    const grid = screen.getByRole('grid', { name: 'Example sheet' });
    expect(grid).toHaveAttribute('aria-rowcount', '862');
    expect(grid).toHaveAttribute('aria-colcount', '4');
    expect(screen.getAllByRole('row').length).toBeLessThan(60);
    expect(screen.queryByText('Example 860')).toBeNull();
    expect(screen.getByText('9,999')).toBeInTheDocument();
  });

  it('draws the rows at the place it is scrolled to', () => {
    render(<Sheet count={860} />);
    const grid = screen.getByRole('grid');
    Object.defineProperty(grid, 'clientHeight', { value: 360 });
    grid.scrollTop = 500 * 36;
    fireEvent.scroll(grid);
    expect(screen.getByText('Example 501')).toBeInTheDocument();
    expect(screen.queryByText('Example 30')).toBeNull();
    expect(cell('Example 501').closest('[role=row]')).toHaveAttribute('aria-rowindex', '502');
    // The place of the keyboard is still there, so Tab finds the table.
    expect(screen.getByText('r1').closest('[role=gridcell]')).toHaveAttribute('tabindex', '0');
  });

  it('has one stop for Tab; arrows move, also into the header', () => {
    const { container } = render(<Sheet onSort={() => {}} />);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    act(() => cell('r1').focus());
    key('ArrowRight');
    expect(cell('Example 1')).toHaveFocus();
    key('ArrowDown');
    expect(cell('Example 2')).toHaveFocus();
    key('End');
    expect(document.activeElement).toHaveAttribute('data-key', 'state');
    key('Home', { ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Example no.' })).toHaveFocus();
    key('End', { ctrlKey: true });
    expect(document.activeElement).toHaveAttribute('data-row', 'r5');
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('sorts from the header and says the direction', () => {
    const onSort = vi.fn();
    render(<Sheet sort={{ key: 'amount', dir: 'desc' }} onSort={onSort} />);
    expect(screen.getByRole('columnheader', { name: 'Example amount' })).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader', { name: 'Example no.' })).toHaveAttribute('aria-sort', 'none');
    expect(screen.getByRole('columnheader', { name: 'Example name' })).not.toHaveAttribute('aria-sort');
    fireEvent.click(screen.getByRole('button', { name: 'Example amount' }));
    expect(onSort).toHaveBeenCalledWith('amount');
  });

  it('Enter opens the field, Enter again saves and goes down', () => {
    render(<Sheet />);
    act(() => cell('Example 1').focus());
    key('Enter');
    const field = screen.getByRole('textbox', { name: 'Example name' });
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: 'Example new' } });
    key('Enter');
    expect(cell('Example new')).toBeInTheDocument();
    expect(cell('Example 2')).toHaveFocus();
  });

  it('typing starts with that letter, Tab saves and goes to the right, Escape leaves the old value', () => {
    render(<Sheet />);
    act(() => cell('Example 1').focus());
    key('A');
    expect(screen.getByRole('textbox')).toHaveValue('A');
    key('Tab');
    expect(cell('A')).toBeInTheDocument();
    expect(cell('100')).toHaveFocus();
    key('F2');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '7' } });
    key('Escape');
    expect(cell('100')).toHaveFocus();
  });

  it('shows the problem and keeps the field open; an unchanged value is not sent', async () => {
    const save = vi.fn((_row: Row, _key: string, value: string) => Promise.resolve(value === 'x' ? 'Example problem' : null));
    render(<Sheet save={save} />);
    fireEvent.doubleClick(cell('100'));
    key('Enter');
    expect(save).not.toHaveBeenCalled();
    fireEvent.doubleClick(cell('100'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'x' } });
    key('Enter');
    expect(await screen.findByRole('alert')).toHaveTextContent('Example problem');
    expect(screen.getByRole('textbox')).toHaveValue('x');
    expect(screen.getByRole('textbox')).toBeInvalid();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '5' } });
    key('Enter');
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'r1' }), 'amount', '5');
  });

  it('a save that breaks says so and keeps the text', async () => {
    render(<Sheet save={() => Promise.reject(new Error('no'))} />);
    fireEvent.doubleClick(cell('100'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '5' } });
    key('Enter');
    expect(await screen.findByRole('alert')).toHaveTextContent('Not saved. Try again.');
    expect(screen.getByRole('textbox')).toHaveValue('5');
  });

  it('leaving the field saves once', () => {
    const save = vi.fn(() => null);
    render(<Sheet save={save} />);
    fireEvent.doubleClick(cell('100'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '5' } });
    act(() => screen.getByRole('textbox').blur());
    expect(save).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('a select column offers its options', () => {
    render(<Sheet count={1} />);
    fireEvent.doubleClick(cell('open'));
    fireEvent.change(screen.getByRole('combobox', { name: 'Example state' }), { target: { value: 'done' } });
    key('Enter');
    expect(cell('done')).toBeInTheDocument();
  });

  it('a cell that must not be changed is read-only: Enter follows its link or opens the row', () => {
    const onOpen = vi.fn();
    render(<Sheet onOpen={onOpen} />);
    expect(cell('200')).toHaveAttribute('aria-readonly', 'true');
    expect(cell('100')).not.toHaveAttribute('aria-readonly');
    fireEvent.doubleClick(cell('200'));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'r2' }));
    const followed = vi.fn((event: Event) => event.preventDefault());
    screen.getByRole('link', { name: 'r1' }).addEventListener('click', followed);
    act(() => cell('r1').focus());
    key('Enter');
    expect(followed).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('without rows it shows the empty text under the header', () => {
    render(<Sheet count={0} empty={<p>Example nothing</p>} total={{ no: 'Total' }} />);
    expect(screen.getByText('Example nothing')).toBeInTheDocument();
    expect(screen.queryByText('Total')).toBeNull();
    expect(screen.getAllByRole('columnheader')).toHaveLength(4);
  });

  it('phone: rows of a list in steps, and the totals', () => {
    setViewport('phone');
    render(<Sheet count={70} total={{ amount: '9,999' }} />);
    expect(screen.queryByRole('grid')).toBeNull();
    const list = screen.getByRole('list', { name: 'Example sheet' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(60);
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(70);
    expect(screen.getByText('9,999')).toBeInTheDocument();
  });

  it('going to another window keeps the field open and saves nothing', () => {
    const save = vi.fn(() => null);
    render(<Sheet save={save} />);
    fireEvent.doubleClick(cell('100'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '5' } });
    // The window loses the focus: the field gets a blur and stays the active element.
    fireEvent.blur(screen.getByRole('textbox'));
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('5');
  });

  it('a half-typed date is not saved as empty', () => {
    const save = vi.fn(() => null);
    const dates: DataGridColumn<Row>[] = [{ key: 'due', header: 'Example date', width: 9, cell: () => 'Example day', edit: { kind: 'date', value: () => '2026-12-01' } }];
    render(<Sheet count={1} columns={dates} save={save} />);
    fireEvent.doubleClick(cell('Example day'));
    const field = document.querySelector<HTMLInputElement>('input[type=date]')!;
    fireEvent.change(field, { target: { value: '' } });
    Object.defineProperty(field, 'validity', { value: { badInput: true } });
    key('Enter');
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Finish the date.');
  });

  it('when the row of an open field is gone, the other cells still open', () => {
    const rows = make(9);
    const save = () => 'Example problem';
    const { rerender } = render(<Sheet rows={rows} save={save} />);
    fireEvent.doubleClick(cell('Example 3'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'x' } });
    key('Enter');
    rerender(<Sheet rows={rows.filter((row) => row.id !== 'r3')} save={save} />);
    fireEvent.doubleClick(cell('Example 5'));
    expect(screen.getByRole('textbox')).toHaveValue('Example 5');
  });

  it('when a saved row leaves the table, the focus goes to the row in its place, not to the top', async () => {
    const rows = make(30);
    let done!: (problem: null) => void;
    const save = () => new Promise<null>((resolve) => (done = resolve));
    const { rerender } = render(<Sheet rows={rows} save={save} />);
    fireEvent.doubleClick(cell('Example 20'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'x' } });
    key('Enter');
    rerender(<Sheet rows={rows.filter((row) => row.id !== 'r20')} save={save} />);
    await act(async () => done(null));
    expect(cell('Example 21')).toHaveFocus();
  });
});
