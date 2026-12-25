import { useState } from 'react';
import { ContainedList, Select, SelectItem } from '@carbon/react';
import { Building, DocumentSigned, Money } from '@carbon/icons-react';
import { Amount, formatDayShort, ListPage, ListRow, MEANING_TONE, StatusTag, type StatusTone } from '@reika-ds/react';

// The pattern for every list: one row (Search, Filter, Add), one line of status tabs, compact rows. Invented data.
type Status = 'draft' | 'sent' | 'signed' | 'late' | 'ended';
const STATUS: Record<Status, { label: string; tone: StatusTone }> = {
  draft: { label: 'Draft', tone: MEANING_TONE.draft },
  sent: { label: 'Sent', tone: MEANING_TONE.waiting },
  signed: { label: 'Signed', tone: MEANING_TONE.done },
  late: { label: 'Late', tone: MEANING_TONE.late },
  ended: { label: 'Ended', tone: MEANING_TONE.stopped },
};
const TODAY = new Date('2026-12-25T02:00:00Z');
const OWNERS = ['Person One', 'Person Two'];

const deals: Array<{ id: string; title: string; client: string; owner: string; status: Status; amount: number; date: string }> = [
  { id: '1', title: 'Website for Example Bakery', client: 'Example Bakery Co', owner: OWNERS[0], status: 'signed', amount: 120_000_000, date: '2026-12-24' },
  { id: '2', title: 'Spring campaign with a rather long name for a phone', client: 'Example Travel and Tours', owner: OWNERS[1], status: 'late', amount: 1_200_000_000, date: '2026-12-22' },
  { id: '3', title: 'Logo refresh', client: 'Example Dental', owner: OWNERS[0], status: 'sent', amount: 35_000_000, date: '2026-12-21' },
  { id: '4', title: 'Monthly care 2027', client: 'Example Hotel', owner: OWNERS[1], status: 'draft', amount: 96_000_000, date: '2026-12-20' },
  { id: '5', title: 'Product photos', client: 'Example Shoes', owner: OWNERS[0], status: 'signed', amount: 18_000_000, date: '2026-12-18' },
  { id: '6', title: 'Booking page', client: 'Example Spa', owner: OWNERS[0], status: 'sent', amount: 54_000_000, date: '2026-12-15' },
  { id: '7', title: 'Search ads, first quarter', client: 'Example Furniture', owner: OWNERS[1], status: 'signed', amount: 210_000_000, date: '2026-12-12' },
  { id: '8', title: 'Shop move', client: 'Example Garden', owner: OWNERS[0], status: 'draft', amount: 75_000_000, date: '2026-12-10' },
  { id: '9', title: 'Training day', client: 'Example School', owner: OWNERS[1], status: 'ended', amount: 12_000_000, date: '2026-12-03' },
  { id: '10', title: 'Brand book', client: 'Example Coffee', owner: OWNERS[0], status: 'signed', amount: 64_000_000, date: '2026-12-01' },
  { id: '11', title: 'Video series', client: 'Example Gym', owner: OWNERS[1], status: 'sent', amount: 88_000_000, date: '2026-11-28' },
  { id: '12', title: 'Email setup', client: 'Example Clinic', owner: OWNERS[0], status: 'ended', amount: 9_000_000, date: '2026-11-20' },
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
          add: {
            options: [
              { id: 'contract', label: 'Contract', icon: DocumentSigned, onClick: () => {} },
              { id: 'payment', label: 'Client payment', icon: Money, onClick: () => {} },
              { id: 'cost', label: 'Supplier cost', icon: Building, onClick: () => {} },
            ],
          },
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
          total: deals.length,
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
              end={<Amount value={deal.amount} short />}
              endMeta={formatDayShort(deal.date, TODAY)}
            />
          ))}
        </ContainedList>
      </ListPage>
    </div>
  );
}
