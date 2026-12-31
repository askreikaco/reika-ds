import { useState } from 'react';
import {
  BarChart,
  CompletionNudge,
  CompletionRing,
  InlineEditGroup,
  InlineEditSection,
  MonthCountCalendar,
  PresetChips,
  StackedBarChart,
} from '@reika-ds/react';
import { Calendar, ChartBar } from '@carbon/icons-react';
import { Cell, Section } from './shared';

const CATS = ['Example a', 'Example b', 'Example c', 'Example d'];

// Patterns promoted from the HR module: charts, calendar, inline edit, completion and chips.
export function PromotedPatternsPage() {
  const [preset, setPreset] = useState('month');
  const [selected, setSelected] = useState('2026-12-03');
  const [name, setName] = useState('Example name');
  return (
    <>
      <Section title="Charts: bar, comparison, horizontal, diverging">
        <div style={{ inlineSize: '100%', display: 'grid', gap: '1.5rem' }}>
          <BarChart label="Example bar with comparison" data={CATS.map((c, i) => ({ label: c, value: i + 3 }))} comparison={{ name: 'Example last year', values: [2, 4, 3, 5] }} barName="Example this year" />
          <BarChart label="Example sorted horizontal" orientation="horizontal" sort="desc" data={CATS.map((c, i) => ({ label: c, value: [4, 9, 2, 6][i] }))} />
          <BarChart label="Example diverging" orientation="horizontal" diverging data={CATS.map((c, i) => ({ label: c, value: [-4, 3, -1, 5][i] }))} />
          <StackedBarChart label="Example stacked" categories={['Example jan', 'Example feb']} series={[{ name: 'Example salary', values: [10, 12] }, { name: 'Example bonus', values: [2, 3] }]} />
        </div>
      </Section>
      <Section title="Month count calendar">
        <div style={{ inlineSize: '100%' }}>
          <MonthCountCalendar
            label="Example calendar"
            year={2026}
            month={12}
            counts={{ '2026-12-03': { a: 2, b: 1 }, '2026-12-09': { a: 1 }, '2026-12-24': { mark: true }, '2026-12-25': { a: 1, mark: true } }}
            selected={selected}
            onSelect={setSelected}
            locale="en"
          />
        </div>
      </Section>
      <Section title="Inline edit (one open at a time)">
        <div style={{ inlineSize: '100%' }}>
          <InlineEditGroup>
            <InlineEditSection id="example-name" title="Example name" view={<p>{name}</p>} onSave={() => {}} onCancel={() => setName('Example name')}>
              <input aria-label="Example name field" value={name} onChange={(e) => setName(e.target.value)} />
            </InlineEditSection>
          </InlineEditGroup>
        </div>
      </Section>
      <Section title="Completion">
        <Cell label="ring with badge">
          <CompletionRing name="Example Person" percent={60} badge={2} />
        </Cell>
        <Cell label="ring with badge, info tone">
          <CompletionRing name="Example Person" percent={60} badge={2} badgeTone="info" />
        </Cell>
        <Cell label="nudge">
          <div className="catalog__wide">
            <CompletionNudge title="Example profile" percent={60} steps={[{ label: 'Example step', href: '#/progress' }]} action={{ label: 'Example continue', href: '#/progress' }} />
          </div>
        </Cell>
        <Cell label="nudge, compact">
          <div className="catalog__wide">
            <CompletionNudge title="Example profile" percent={60} action={{ label: 'Example continue', href: '#/progress' }} compact />
          </div>
        </Cell>
      </Section>
      <Section title="Preset chips">
        <div style={{ inlineSize: '100%' }}>
          <PresetChips
            label="Example period"
            value={preset}
            onChange={setPreset}
            options={[
              { id: 'month', label: 'Example month', icon: Calendar },
              { id: 'quarter', label: 'Example quarter', icon: ChartBar },
              { id: 'year', label: 'Example year' },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
