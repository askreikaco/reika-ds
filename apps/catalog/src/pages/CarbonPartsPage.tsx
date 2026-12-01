import { Accordion, AccordionItem, Button, Column, FormLabel, Grid, HelperText, IconButton, InlineNotification, Search, Select, SelectItem, SkeletonText, Stack, Tag, Tile, TextInput, Toggle } from '@reika-ds/react';
import { Add } from '@carbon/icons-react';
import { Cell, Section } from './shared';

// The @reika-ds/react wrappers over Carbon parts: same props, rds- classes, no new visuals.
export function CarbonPartsPage() {
  return (
    <>
      <Section title="Button and IconButton">
        <Cell label="button">
          <Button kind="primary">Save</Button>
        </Cell>
        <Cell label="icon button">
          <IconButton kind="ghost" label="Add">
            <Add />
          </IconButton>
        </Cell>
      </Section>
      <Section title="Form parts">
        <Cell label="search">
          <Search labelText="Search" placeholder="Search" />
        </Cell>
        <Cell label="text input">
          <TextInput id="cat-ti" labelText="Name" helperText="Shown on the invoice" />
        </Cell>
        <Cell label="select">
          <Select id="cat-select" labelText="Type">
            <SelectItem value="a" text="Option A" />
          </Select>
        </Cell>
        <Cell label="toggle">
          <Toggle id="cat-toggle" labelText="Notify" labelA="Off" labelB="On" />
        </Cell>
        <Cell label="form label">
          <FormLabel>Field label</FormLabel>
        </Cell>
      </Section>
      <Section title="Helper text">
        <Cell label="HelperText">
          <HelperText>Use 8 characters or more.</HelperText>
        </Cell>
      </Section>
      <Section title="Layout">
        <Cell label="grid, stack and tile">
          <div style={{ inlineSize: '100%' }}>
            <Grid>
              <Column sm={4} md={4} lg={8}>
                <Stack gap={3}>
                  <Tile>Tile one</Tile>
                  <Tag>Tag</Tag>
                </Stack>
              </Column>
              <Column sm={4} md={4} lg={8}>
                <SkeletonText />
              </Column>
            </Grid>
          </div>
        </Cell>
      </Section>
      <Section title="Feedback">
        <Cell label="inline notification">
          <InlineNotification kind="info" title="Saved" subtitle="Your change is stored." />
        </Cell>
        <Cell label="accordion">
          <Accordion>
            <AccordionItem title="More detail">Text inside the accordion.</AccordionItem>
          </Accordion>
        </Cell>
      </Section>
    </>
  );
}
