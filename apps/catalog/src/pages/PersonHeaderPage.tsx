import { Button } from '@carbon/react';
import { PersonHeader } from '@reika-ds/react';
import { Section } from './shared';

const meta = ['Content Writer', 'Creative', 'Since 02/2022'];
const tags = [
  { label: 'Active', tone: 'good' as const },
  { label: 'Probation', tone: 'purple' as const },
];
const actions = (
  <>
    <Button kind="secondary" size="md">
      Message
    </Button>
    <Button kind="primary" size="md">
      Edit
    </Button>
  </>
);

export function PersonHeaderPage() {
  return (
    <>
      <Section title="Full: back, meta, tags, actions">
        <div style={{ inlineSize: '100%' }}>
          <PersonHeader
            name="Khanh Do"
            meta={meta}
            tags={tags}
            actions={actions}
            back={{ label: 'Example back', onClick: () => {} }}
          />
        </div>
      </Section>
      <Section title="No actions, no back, avatar photo">
        <div style={{ inlineSize: '100%' }}>
          <PersonHeader name="Lan Tran" avatarSrc="/does-not-exist.png" meta={['Example role']} tags={[{ label: 'Active', tone: 'good' }]} />
        </div>
      </Section>
      <Section title="Initials override">
        <div style={{ inlineSize: '100%' }}>
          <PersonHeader name="Minh Pham" initials="MP" meta={meta} />
        </div>
      </Section>
    </>
  );
}
