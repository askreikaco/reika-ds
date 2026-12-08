import { Button } from '@carbon/react';
import { Card, DetailPage, LabelValue, PersonHeader, type DetailPageTab } from '@reika-ds/react';
import { Section } from './shared';

const header = (
  <PersonHeader
    name="Khanh Do"
    meta={['Content Writer', 'Creative', 'Since 02/2022']}
    tags={[
      { label: 'Active', tone: 'good' },
      { label: 'Probation', tone: 'purple' },
    ]}
    actions={
      <>
        <Button kind="secondary" size="md">
          Message
        </Button>
        <Button kind="primary" size="md">
          Edit
        </Button>
      </>
    }
    back={{ label: 'Example back', onClick: () => {} }}
  />
);

const tabs: DetailPageTab[] = [
  { id: 'overview', label: 'Overview', content: <p>Example overview content.</p> },
  { id: 'job', label: 'Job', content: <p>Example job content.</p> },
  { id: 'time-off', label: 'Time off', content: <p>Example time off content.</p> },
  { id: 'documents', label: 'Documents', content: <p>Example documents content.</p> },
];

const aside = (
  <Card title="Details">
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <LabelValue label="Manager" value="Example Manager" />
      <LabelValue label="Start date" value="02/2022" />
      <LabelValue label="Location" value="Example location" />
      <LabelValue label="Email" value="example@example.test" />
    </div>
  </Card>
);

export function DetailPagePage() {
  return (
    <>
      <Section title="Option A: layout stacked">
        <div style={{ inlineSize: '100%' }}>
          <DetailPage header={header} tabs={tabs} aside={aside} layout="stacked" tabsLabel="Example sections" />
        </div>
      </Section>
      <Section title="Option B: layout aside (two columns from lg)">
        <div style={{ inlineSize: '100%' }}>
          <DetailPage header={header} tabs={tabs} aside={aside} layout="aside" tabsLabel="Example sections" />
        </div>
      </Section>
    </>
  );
}
