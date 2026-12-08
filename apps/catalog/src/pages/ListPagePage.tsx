import { useState } from 'react';
import { Button } from '@carbon/react';
import { Avatar, DataTable, ListPage, StatusTag, type DataTableRow, type StatusTone } from '@reika-ds/react';
import { Section } from './shared';

type Status = { label: string; tone: StatusTone };

const ACTIVE: Status = { label: 'Active', tone: 'good' };
const PROBATION: Status = { label: 'Probation', tone: 'purple' };

const people: Array<{ id: string; name: string; role: string; status: Status }> = [
  { id: 'p1', name: 'Khanh Do', role: 'Content Writer', status: ACTIVE },
  { id: 'p2', name: 'Lan Tran', role: 'Designer', status: ACTIVE },
  { id: 'p3', name: 'Minh Pham', role: 'Developer', status: PROBATION },
  { id: 'p4', name: 'Hoa Nguyen', role: 'Account Manager', status: ACTIVE },
  { id: 'p5', name: 'Quang Le', role: 'Developer', status: ACTIVE },
  { id: 'p6', name: 'Thu Vo', role: 'Recruiter', status: PROBATION },
  { id: 'p7', name: 'Duc Hoang', role: 'Accountant', status: ACTIVE },
  { id: 'p8', name: 'Mai Bui', role: 'Support Lead', status: ACTIVE },
];

const columns = [
  { key: 'name', header: 'Example name' },
  { key: 'role', header: 'Example role' },
  { key: 'status', header: 'Example status' },
];

const rows: DataTableRow[] = people.map((p) => ({
  id: p.id,
  name: p.name,
  role: p.role,
  status: <StatusTag tone={p.status.tone}>{p.status.label}</StatusTag>,
}));

export function ListPagePage() {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'ready' | 'loading' | 'error' | 'empty'>('ready');
  const shown = rows.filter((row) => String(row.name).toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <Section title="Staff list, phone rows edge to edge">
        <div style={{ inlineSize: '100%' }}>
          <ListPage
            title="Example staff"
            count={people.length}
            countLabel={(n) => `${n} people`}
            actions={
              <Button kind="primary" size="md">
                Example add
              </Button>
            }
            fullBleedPhone
            state={state}
            onRetry={() => setState('ready')}
            emptyTitle="Example empty"
            toolbar={{
              search: { value: query, onChange: setQuery, placeholder: 'Example search' },
              quick: [
                { id: 'active', label: 'Active', selected: false },
                { id: 'probation', label: 'Probation', selected: false },
              ],
              onQuick: () => {},
            }}
          >
            <DataTable
              columns={columns}
              rows={shown}
              phoneList={(row) => {
                const person = people.find((p) => p.id === row.id)!;
                return {
                  title: person.name,
                  meta: person.role,
                  leading: <Avatar name={person.name} size="md" />,
                  badge: <StatusTag tone={person.status.tone}>{person.status.label}</StatusTag>,
                };
              }}
            />
          </ListPage>
        </div>
      </Section>
      <Section title="State switch (demo)">
        <div className="catalog__row">
          {(['ready', 'loading', 'error', 'empty'] as const).map((s) => (
            <Button key={s} kind="tertiary" size="sm" onClick={() => setState(s)}>
              {s}
            </Button>
          ))}
        </div>
      </Section>
    </>
  );
}
