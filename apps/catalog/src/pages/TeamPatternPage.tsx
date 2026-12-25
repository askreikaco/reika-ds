import { useState } from 'react';
import { Email, Phone } from '@carbon/icons-react';
import {
  Avatar,
  BarChart,
  ChartCard,
  DataTable,
  InlineNotification,
  List,
  ListRow,
  MonthCountCalendar,
  Stat,
  StatGrid,
  StatusTag,
  TimeInput,
  type DataTableRow,
} from '@reika-ds/react';
import { Section } from './shared';

// The parts of a team page: requests to approve, two figures per row on phone, a time field, a table with a total.
// Invented data.
const columns = [
  { key: 'name', header: 'Name' },
  { key: 'days', header: 'Days', numeric: true },
  { key: 'hours', header: 'Overtime', numeric: true },
];
const rows: DataTableRow[] = [
  { id: '1', name: 'Person One', days: '21', hours: '3h' },
  { id: '2', name: 'Person Two', days: '19', hours: '0h' },
  { id: '3', name: 'Person Three', days: '22', hours: '6h' },
];

export function TeamPatternPage() {
  const [answer, setAnswer] = useState('');
  const [from, setFrom] = useState('18:30');
  const [to, setTo] = useState('');
  const pair = (who: string): [{ label: string; onClick: () => void }, { label: string; onClick: () => void }] => [
    { label: 'Approve', onClick: () => setAnswer(`Approved: ${who}`) },
    { label: 'Refuse', onClick: () => setAnswer(`Refused: ${who}`) },
  ];
  return (
    <>
      <Section title="Two figures per row on phone">
        <div style={{ inlineSize: '100%' }}>
          <StatGrid cols={4} phoneColumns={2}>
            <Stat label="Days off left" value="8" />
            <Stat label="Overtime" value="9h" sub="December" />
            <Stat label="Subsidy" value="161M ₫" />
            <Stat label="In the office" value="12" />
          </StatGrid>
        </div>
      </Section>
      <Section title="List with choices">
        <div style={{ inlineSize: '100%' }}>
          <List label="To approve" showLabel meta="2" surface="card">
            <ListRow title="Person One" leading={<Avatar name="Person One" />} meta="Off, Tue 22 Dec, 1 day" choices={pair('Person One')} />
            <ListRow title="Person Two with a rather long name" leading={<Avatar name="Person Two" />} meta="Overtime, Wed 23 Dec, 18:30 to 21:00" choices={pair('Person Two')} />
          </List>
          <p className="catalog__note" aria-live="polite">{answer || 'Nothing answered yet'}</p>
          <List label="Team">
            <ListRow title="Person Three" leading={<Avatar name="Person Three" />} meta="Design" badge={<StatusTag tone="good">In</StatusTag>} truncate />
            <ListRow title="Person Four" leading={<Avatar name="Person Four" />} meta="Finance" badge={<StatusTag tone="neutral">Off</StatusTag>} truncate />
          </List>
        </div>
      </Section>
      <Section title="List with icon links">
        <div style={{ inlineSize: '100%' }}>
          <List label="Contacts">
            {['Person One', 'Person Two with a rather long name'].map((who) => (
              <ListRow
                key={who}
                title={who}
                meta="Example Company"
                onClick={() => setAnswer(`Opened: ${who}`)}
                links={[
                  { icon: Email, label: `Write to ${who}`, href: 'mailto:person@example.com' },
                  { icon: Phone, label: `Call ${who}`, href: 'tel:0900000001' },
                ]}
              />
            ))}
          </List>
        </div>
      </Section>
      <Section title="Time, 24 hours">
        <TimeInput label="From" value={from} onChange={setFrom} helper="Digits are enough: 1830" />
        <TimeInput label="To" value={to} onChange={setTo} />
      </Section>
      <Section title="Table with a total">
        <div style={{ inlineSize: '100%' }}>
          <DataTable
            columns={columns}
            rows={rows}
            total={{ name: 'Total', days: '62', hours: '9h' }}
            phoneList={(row) => ({ title: String(row.name), end: String(row.days), endMeta: String(row.hours), truncate: true })}
          />
        </div>
      </Section>
      <Section title="Notice, chart and calendar">
        <div style={{ inlineSize: '100%', display: 'grid', gap: '1rem' }}>
          <InlineNotification kind="info" lowContrast hideCloseButton title="Holiday on Thu 1 Jan" text="The office is closed." />
          <ChartCard title="Overtime by month" height="sm">
            <svg viewBox="0 0 320 160" role="img" aria-label="Example chart" width="100%" height="100%">
              <text x="0" y="20" fontSize="12">10h</text>
              <text x="0" y="150" fontSize="12">Oct</text>
              <text x="280" y="150" fontSize="12">Dec</text>
            </svg>
          </ChartCard>
          <BarChart label="Example bars" data={[{ label: 'Oct', value: 4 }, { label: 'Nov', value: 7 }, { label: 'Dec', value: 9 }]} />
          <MonthCountCalendar
            label="Example calendar"
            year={2026}
            month={12}
            selected="2026-12-22"
            counts={{ '2026-12-22': { a: 2, b: 1 }, '2026-12-23': { a: 1 }, '2026-12-24': { b: 3 } }}
            labels={{ seriesA: 'Off', seriesB: 'Overtime' }}
          />
        </div>
      </Section>
    </>
  );
}
