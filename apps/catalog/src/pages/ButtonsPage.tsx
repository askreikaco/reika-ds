import { Button, type ButtonKind, type ButtonSize } from '@reika-ds/react';
import { Add, Search } from '@carbon/icons-react';
import { Cell, Section } from './shared';

const KINDS: ButtonKind[] = ['primary', 'secondary', 'tertiary', 'ghost', 'danger', 'danger-tertiary', 'danger-ghost'];
const SIZES: ButtonSize[] = ['sm', 'md', 'lg'];

// Every Button kind and size, the brand and wide variants, and icon-only buttons with a count badge (light and dark
// follow the catalog theme switch).
export function ButtonsPage() {
  return (
    <>
      {SIZES.map((size) => (
        <Section key={size} title={`Kinds, size ${size}`}>
          {KINDS.map((kind) => (
            <Cell key={kind} label={`${kind} ${size}`}>
              <Button kind={kind} size={size}>
                Example {kind}
              </Button>
            </Cell>
          ))}
        </Section>
      ))}
      <Section title="Icon only, with count badge">
        {SIZES.map((size) => (
          <Cell key={size} label={`icon only, ${size}, count 3`}>
            <Button kind="ghost" size={size} iconOnly label="Example search" icon={Search} count={3} />
          </Cell>
        ))}
        <Cell label="icon only, count 0 (no badge)">
          <Button kind="ghost" iconOnly label="Example add" icon={Add} count={0} />
        </Cell>
        <Cell label="icon only, count 120 (capped at 99+)">
          <Button kind="ghost" iconOnly label="Example inbox" icon={Search} count={120} />
        </Cell>
      </Section>
      <Section title="Brand, wide, loading">
        <Cell label="brand primary (signed-out pages)">
          <Button kind="primary" brand>
            Example brand
          </Button>
        </Cell>
        <Cell label="wide primary">
          <Button kind="primary" wide>
            Example wide
          </Button>
        </Cell>
        <Cell label="loading">
          <Button kind="primary" loading>
            Example loading
          </Button>
        </Cell>
      </Section>
    </>
  );
}
