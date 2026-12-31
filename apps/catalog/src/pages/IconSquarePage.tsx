import { IconSquare, List, ListRow, type IconSquareTone } from '@reika-ds/react';
import { Calendar, ChatBot, Document, Flag, Money, TaskView, Time, Trophy } from '@carbon/icons-react';
import { Section } from './shared';

const ALL: { icon: typeof Flag; tone: IconSquareTone }[] = [
  { icon: Calendar, tone: 1 },
  { icon: Flag, tone: 2 },
  { icon: Trophy, tone: 3 },
  { icon: ChatBot, tone: 4 },
  { icon: Document, tone: 5 },
  { icon: Money, tone: 6 },
  { icon: Time, tone: 7 },
  { icon: TaskView, tone: 8 },
];

export function IconSquarePage() {
  return (
    <>
      <Section title="Tones">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {ALL.map(({ icon, tone }) => <IconSquare key={tone} icon={icon} tone={tone} />)}
        </div>
      </Section>
      <Section title="Small">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {ALL.map(({ icon, tone }) => <IconSquare key={tone} icon={icon} tone={tone} size="sm" />)}
        </div>
      </Section>
      <Section title="In a row">
        <List label="Example rows">
          <ListRow leading={<IconSquare icon={Flag} tone={2} />} title="Example holiday" meta="Fri 1 Jan" />
          <ListRow leading={<IconSquare icon={Document} tone={5} />} title="Example papers" meta="Two files" />
        </List>
      </Section>
    </>
  );
}
