import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from '../Button/Button.js';
import {
  Accordion,
  AccordionItem,
  Column,
  FormLabel,
  Grid,
  IconButton,
  InlineNotification,
  Modal,
  Search,
  Select,
  SelectItem,
  SkeletonText,
  Stack,
  Tag,
  Tile,
  TextInput,
  Toggle,
} from './Wrappers.js';

describe('Carbon wrappers', () => {
  it.each([
    ['Button', <Button key="b">Save</Button>, 'rds-btn'],
    ['Grid', <Grid key="g"><Column>a</Column></Grid>, 'rds-grid'],
    ['Column', <Grid key="g2"><Column>a</Column></Grid>, 'rds-column'],
    ['Search', <Search key="s" labelText="Find" />, 'rds-search'],
    ['FormLabel', <FormLabel key="f">Name</FormLabel>, 'rds-form-label'],
    ['Stack', <Stack key="st" gap={3}>x</Stack>, 'rds-stack'],
    ['Tag', <Tag key="t">Draft</Tag>, 'rds-tag'],
    ['InlineNotification', <InlineNotification key="n" title="Saved" text="Done" />, 'rds-inline-notification'],
    ['SkeletonText', <SkeletonText key="k" />, 'rds-skeleton-text'],
    ['TextInput', <TextInput key="ti" id="ti" labelText="Name" />, 'rds-text-input'],
    ['Select', <Select key="se" id="se" labelText="Pick"><SelectItem value="a" text="A" /></Select>, 'rds-select'],
    ['SelectItem', <Select key="se2" id="se2" labelText="Pick"><SelectItem value="a" text="A" className="x" /></Select>, 'rds-select-item'],
    ['Tile', <Tile key="tl">Tile</Tile>, 'rds-tile'],
    ['Toggle', <Toggle key="to" id="to" labelText="On" labelA="No" labelB="Yes" />, 'rds-toggle'],
    ['Accordion', <Accordion key="ac"><AccordionItem title="T">x</AccordionItem></Accordion>, 'rds-accordion'],
    ['AccordionItem', <Accordion key="ac2"><AccordionItem title="T">x</AccordionItem></Accordion>, 'rds-accordion-item'],
    ['IconButton', <IconButton key="ib" label="Close" />, 'rds-icon-button'],
  ])('%s renders with its rds- class', (_name, element, cls) => {
    const { container, unmount } = render(element);
    expect(container.querySelector(`.${cls}`)).not.toBeNull();
    unmount();
  });

  it('keeps caller classes next to the rds- class', () => {
    const { container } = render(<Button className="mine" kind="primary">Go</Button>);
    const btn = container.querySelector('button');
    expect(btn?.className).toContain('rds-btn');
    expect(btn?.className).toContain('mine');
  });

  it('Modal takes its props and renders the rds-modal class when open', () => {
    const { container } = render(
      <Modal open modalHeading="Confirm" primaryButtonText="Yes" secondaryButtonText="No" onRequestClose={() => {}} onRequestSubmit={() => {}} />,
    );
    expect(container.querySelector('.rds-modal')).not.toBeNull();
  });
});

describe('Toggle (switch)', () => {
  it('has role switch, a label, and toggles aria-checked on click', () => {
    const { container } = render(<Toggle id="example-toggle" labelText="Example notify" labelA="Off" labelB="On" defaultToggled={false} />);
    const toggle = screen.getByRole('switch', { name: 'Example notify' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelector('.rds-toggle')).not.toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });
});
