import { useState } from 'react';
import { ContainedList, Select, SelectItem } from '@carbon/react';
import { ListPage, ListRow, StatusTag, type StatusTone } from '@reika-ds/react';

// The pattern for every list: one row (Search, Filter, Add), one line of status tabs, compact rows. Invented data.
type Status = 'draft' | 'sent' | 'signed' | 'late' | 'ended';
const STATUS: Record<Status, { label: string; tone: StatusTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'info' },
  signed: { label: 'Signed', tone: 'good' },
  late: { label: 'Late', tone: 'bad' },
  ended: { label: 'Ended', tone: 'neutral' },
};
const OWNERS = ['Person One', 'Person Two'];

const deals: Array<{ id: string; title: string; client: string; owner: string; status: Status; amount: string; date: string }> = [
  { id: '1', title: 'Website for Example Bakery', client: 'Example Bakery Co', owner: OWNERS[0], status: 'signed', amount: '120 M', date: '24 Dec' },
  { id: '2', title: 'Spring campaign with a rather long name for a phone', client: 'Example Travel and Tours', owner: OWNERS[1], status: 'late', amount: '1.2 B', date: '22 Dec' },
  { id: '3', title: 'Logo refresh', client: 'Example Dental', owner: OWNERS[0], status: 'sent', amount: '35 M', date: '21 Dec' },
  { id: '4', title: 'Monthly care 2027', client: 'Example Hotel', owner: OWNERS[1], status: 'draft', amount: '96 M', date: '20 Dec' },
  { id: '5', title: 'Product photos', client: 'Example Shoes', owner: OWNERS[0], status: 'signed', amount: '18 M', date: '18 Dec' },
  { id: '6', title: 'Booking page', client: 'Example Spa', owner: OWNERS[0], status: 'sent', amount: '54 M', date: '15 Dec' },
  { id: '7', title: 'Search ads, first quarter', client: 'Example Furniture', owner: OWNERS[1], status: 'signed', amount: '210 M', date: '12 Dec' },
  { id: '8', title: 'Shop move', client: 'Example Garden', owner: OWNERS[0], status: 'draft', amount: '75 M', date: '10 Dec' },
  { id: '9', title: 'Training day', client: 'Example School', owner: OWNERS[1], status: 'ended', amount: '12 M', date: '3 Dec' },
  { id: '10', title: 'Brand book', client: 'Example Coffee', owner: OWNERS[0], status: 'signed', amount: '64 M', date: '1 Dec' },
  { id: '11', title: 'Video series', client: 'Example Gym', owner: OWNERS[1], status: 'sent', amount: '88 M', date: '28 Nov' },
  { id: '12', title: 'Email setup', client: 'Example Clinic', owner: OWNERS[0], status: 'ended', amount: '9 M', date: '20 Nov' },
];

export function ListPatternPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [owner, setOwner] = useState('');
  const [sort, setSort] = useState('date');

  const found = deals.filter((deal) => `${deal.title} ${deal.client}`.toLowerCase().includes(query.toLowerCase()) && (!owner || deal.owner === owner));
  const shown = found.filter((deal) => status === 'all' || deal.status === status);
  if (sort === 'name') shown.sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div className="catalog__screen">
      <ListPage
        title="Example contracts"
        fullBleedPhone
        toolbar={{
          search: { value: query, onChange: setQuery },
          add: { label: 'Add contract', onClick: () => {} },
          tabs: {
            label: 'Status',
            value: status,
            onChange: setStatus,
            items: [
              { id: 'all', label: 'All', count: found.length },
              ...(Object.keys(STATUS) as Status[]).map((id) => ({ id, label: STATUS[id].label, count: found.filter((deal) => deal.status === id).length })),
            ],
          },
          filters: (
            <Select id="example-owner" labelText="Owner" value={owner} onChange={(event) => setOwner(event.target.value)}>
              <SelectItem value="" text="Everyone" />
              {OWNERS.map((name) => (
                <SelectItem key={name} value={name} text={name} />
              ))}
            </Select>
          ),
          activeFilters: owner ? [{ id: 'owner', label: owner, onRemove: () => setOwner('') }] : [],
          onClearFilters: () => setOwner(''),
          resultCount: shown.length,
          sort: { options: [{ id: 'date', label: 'Newest first' }, { id: 'name', label: 'Name' }], value: sort, onChange: setSort },
        }}
      >
        <ContainedList label="" aria-label="Example contracts" kind="on-page">
          {shown.map((deal) => (
            <ListRow
              key={deal.id}
              truncate
              href="#/list-pattern"
              title={deal.title}
              tags={<StatusTag tone={STATUS[deal.status].tone}>{STATUS[deal.status].label}</StatusTag>}
              meta={`${deal.client}, ${deal.owner}`}
              end={deal.amount}
              endMeta={deal.date}
            />
          ))}
        </ContainedList>
      </ListPage>
    </div>
  );
}
