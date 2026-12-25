import { Amount, formatDay, formatDayShort, formatDayTime, MEANING_TONE, personName, StatusTag, type StatusMeaning } from '@reika-ds/react';
import { Cell, Section } from './shared';

const MEANINGS = Object.keys(MEANING_TONE) as StatusMeaning[];
const MOMENT = '2026-12-25T02:05:00Z';

export function FormatPage() {
  return (
    <>
      <Section title="Amount">
        <Cell label="full"><Amount value={10_500_000} /></Cell>
        <Cell label="short"><Amount value={10_500_000} short /></Cell>
        <Cell label="short, below one million"><Amount value={250_000} short /></Cell>
        <Cell label="signed"><Amount value={120_000_000} short signed /></Cell>
        <Cell label="not known"><Amount value={null} /></Cell>
        <Cell label="own text"><Amount value={null} empty="Ask the owner" /></Cell>
      </Section>
      <Section title="Dates and people">
        <Cell label="formatDay">{formatDay(MOMENT)}</Cell>
        <Cell label="formatDayShort, this year">{formatDayShort('2026-12-25', new Date(MOMENT))}</Cell>
        <Cell label="formatDayShort, other year">{formatDayShort('2025-12-25', new Date(MOMENT))}</Cell>
        <Cell label="formatDayTime">{formatDayTime(MOMENT)}</Cell>
        <Cell label="personName">{personName('person.one@example.com')}</Cell>
      </Section>
      <Section title="Status: one colour per meaning (MEANING_TONE)">
        {MEANINGS.map((meaning) => (
          <Cell key={meaning} label={meaning}>
            <StatusTag tone={MEANING_TONE[meaning]}>{meaning.charAt(0).toUpperCase() + meaning.slice(1)}</StatusTag>
          </Cell>
        ))}
      </Section>
    </>
  );
}
