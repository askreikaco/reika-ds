import { useMemo, useState } from 'react';
import { DataGrid, StateBlock, StatusTag, type DataGridColumn } from '@reika-ds/react';
import { Section } from './shared';

interface Row {
  id: string;
  number: string;
  name: string;
  date: string;
  state: string;
  amounts: number[];
}

const STATES = [
  { id: 'open', label: 'Example open' },
  { id: 'done', label: 'Example done' },
];
const COUNT = 860;
const AMOUNTS = 16;

const start: Row[] = Array.from({ length: COUNT }, (_, at) => ({
  id: `r${at + 1}`,
  number: `EX-${String(at + 1).padStart(4, '0')}`,
  name: `Example company ${at + 1}${at % 7 === 0 ? ' with a name that is longer than its column' : ''}`,
  date: `2026-${String((at % 12) + 1).padStart(2, '0')}-${String((at % 28) + 1).padStart(2, '0')}`,
  state: at % 3 === 0 ? 'done' : 'open',
  amounts: Array.from({ length: AMOUNTS }, (__, col) => ((at + 1) * (col + 3) * 137_000) % 90_000_000),
}));

const money = (value: number) => value.toLocaleString('en-US');

export function DataGridPage() {
  const [rows, setRows] = useState(start);
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>({ key: 'number', dir: 'asc' });

  const columns = useMemo<DataGridColumn<Row>[]>(
    () => [
      { key: 'number', header: 'Example no.', width: 8, sortable: true, cell: (row) => <a href="#/data-grid">{row.number}</a> },
      { key: 'name', header: 'Example company', width: 16, sortable: true, cell: (row) => row.name, title: (row) => row.name, edit: { kind: 'text', value: (row) => row.name } },
      { key: 'date', header: 'Example date', width: 9, cell: (row) => row.date, edit: { kind: 'date', value: (row) => row.date } },
      {
        key: 'state',
        header: 'Example state',
        width: 10,
        cell: (row) => <StatusTag tone={row.state === 'done' ? 'good' : 'neutral'}>{STATES.find((state) => state.id === row.state)?.label ?? ''}</StatusTag>,
        edit: { kind: 'select', options: STATES, value: (row) => row.state },
      },
      ...Array.from({ length: AMOUNTS }, (_, col): DataGridColumn<Row> => ({
        key: `a${col}`,
        header: `Example amount ${col + 1}`,
        width: 11,
        numeric: true,
        sortable: true,
        cell: (row) => money(row.amounts[col]),
        edit: { kind: 'number', value: (row) => String(row.amounts[col]) },
      })),
    ],
    [],
  );
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = sort.key.startsWith('a') ? Number(sort.key.slice(1)) : null;
    const sign = sort.dir === 'asc' ? 1 : -1;
    const text = (row: Row) => (sort.key === 'name' ? row.name : row.number);
    return [...rows].sort((a, b) => sign * (col === null ? text(a).localeCompare(text(b)) : a.amounts[col] - b.amounts[col]));
  }, [rows, sort]);
  const total = Object.fromEntries([
    ['number', 'Total'],
    ...Array.from({ length: AMOUNTS }, (_, col) => [`a${col}`, money(rows.reduce((sum, row) => sum + row.amounts[col], 0))]),
  ]);

  const onEdit = (row: Row, key: string, value: string): string | null => {
    if (key.startsWith('a')) {
      const amount = Number(value.replace(/[,.\s]/g, ''));
      if (!Number.isInteger(amount)) return 'Example problem: write a whole number.';
      const amounts = row.amounts.map((old, col) => (col === Number(key.slice(1)) ? amount : old));
      setRows((all) => all.map((item) => (item.id === row.id ? { ...item, amounts } : item)));
      return null;
    }
    setRows((all) => all.map((item) => (item.id === row.id ? { ...item, [key]: value } : item)));
    return null;
  };

  return (
    <>
      <DataGrid
        label="Example sheet"
        rows={sorted}
        rowId={rowId}
        columns={columns}
        sort={sort}
        onSort={(key) => setSort((old) => ({ key, dir: old?.key === key && old.dir === 'asc' ? 'desc' : 'asc' }))}
        total={total}
        onEdit={onEdit}
        rowTone={(row) => (row.id === 'r3' ? 'waiting' : row.id === 'r5' ? 'problem' : undefined)}
        phoneRow={(row) => ({ title: row.name, meta: `${row.number} · ${row.date}`, end: money(row.amounts[0]) })}
      />
      <Section title="No rows">
        <DataGrid
          label="Example empty sheet"
          rows={[]}
          rowId={rowId}
          columns={columns}
          empty={<StateBlock kind="empty" title="Example: nothing here" />}
          phoneRow={(row) => ({ title: row.name })}
        />
      </Section>
    </>
  );
}

function rowId(row: Row) {
  return row.id;
}
