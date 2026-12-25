import { useState } from 'react';
import { Toolbar } from '@reika-ds/react';
import { Cell, Section } from './shared';

const sortOptions = [
  { id: 'name', label: 'Example name' },
  { id: 'date', label: 'Example date' },
];
const columnOptions = [
  { id: 'owner', label: 'Example owner' },
  { id: 'status', label: 'Example status' },
  { id: 'amount', label: 'Example amount' },
];

export function ToolbarPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('open');
  const [sort, setSort] = useState('name');
  const [columns, setColumns] = useState<string[]>(['owner', 'status']);
  const tabs = {
    label: 'Example status',
    value: status,
    onChange: setStatus,
    items: [{ id: 'all', label: 'All', count: 12 }, { id: 'open', label: 'Open', count: 9 }, { id: 'closed', label: 'Closed', count: 3 }],
  };
  const filters = <p className="catalog__note">Example filter: all</p>;

  return (
    <>
      <Section title="Default, with filters">
        <Cell label="search, filter, add, tabs, count, columns">
          <div className="catalog__wide">
            <Toolbar
              search={{ value: query, onChange: setQuery, placeholder: 'Example search' }}
              tabs={tabs}
              add={{ label: 'Example add', onClick: () => {} }}
              resultCount={12}
              filters={filters}
              sort={{ options: sortOptions, value: sort, onChange: setSort }}
              columns={{ options: columnOptions, value: columns, onChange: setColumns }}
              count="Example 12 results"
            />
          </div>
        </Cell>
      </Section>
      <Section title="Compact density">
        <Cell label="compact, search and sort only">
          <div className="catalog__wide">
            <Toolbar
              density="compact"
              search={{ value: '', onChange: () => {} }}
              sort={{ options: sortOptions, value: 'date', onChange: () => {} }}
              count="Example 3 results"
            />
          </div>
        </Cell>
      </Section>
      <Section title="Download">
        <Cell label="tabs and download only: one line">
          <div className="catalog__wide">
            <Toolbar tabs={tabs} download={{ label: 'Example download', onDownload: () => {} }} />
          </div>
        </Cell>
        <Cell label="download icon, in the count line">
          <div className="catalog__wide">
            <Toolbar search={{ value: '', onChange: () => {} }} download={{ label: 'Example download', onDownload: () => {} }} add={{ onClick: () => {} }} />
          </div>
        </Cell>
      </Section>
    </>
  );
}
