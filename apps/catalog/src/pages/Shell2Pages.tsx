import { useState } from 'react';
import {
  AuthCard,
  Button,
  LanguageSelect,
  LockedState,
  MaskedValue,
  Menu,
  OutboxBanner,
  Popover,
  PublicFrame,
  RecordHeader,
  SkipLink,
  StateBlock,
  SyncIndicator,
  Tag,
  ThemeChoice,
  Toolbar,
  Tooltip,
  type ThemeMode,
} from '@reika-ds/react';
import { Copy, Star } from '@carbon/icons-react';
import { Cell, Section } from './shared';

// Shell part 2 (1.0): menus, popovers, tooltips, record header, toolbar filters, public frame, theme and language,
// states. The labels here are "Example" text, like the other catalog pages.

const noop = () => {};

export function MenuPage() {
  return (
    <>
      <Section title="Menu: arrows, Home and End, Escape returns focus">
        <Cell label="menu">
          <Menu
            label="Example actions"
            trigger={<Button kind="tertiary">Example actions</Button>}
            items={[
              { id: 'edit', label: 'Example edit', onSelect: noop },
              { id: 'copy', label: 'Example copy', onSelect: noop },
              { id: 'delete', label: 'Example delete', tone: 'danger', divider: true, onSelect: noop },
            ]}
          />
        </Cell>
        <Cell label="menu with radio and checkbox items">
          <Menu
            label="Example view"
            trigger={<Button kind="tertiary">Example view</Button>}
            items={[
              { id: 'small', label: 'Example small', type: 'radio', checked: true, onSelect: noop },
              { id: 'large', label: 'Example large', type: 'radio', checked: false, onSelect: noop },
              { id: 'wrap', label: 'Example wrap', type: 'checkbox', checked: true, divider: true, onSelect: noop },
            ]}
          />
        </Cell>
      </Section>
      <Section title="Popover: anchored, closes on outside click and Escape, flips at the edge">
        <Cell label="popover with content">
          <Popover label="Example summary" trigger={<Button kind="tertiary">Example details</Button>}>
            <p className="catalog__note">Example: 3 items, 1 waiting to sync.</p>
          </Popover>
        </Cell>
      </Section>
      <Section title="Tooltip: hover and focus, Escape hides, aria-describedby">
        <Cell label="icon button with a tooltip">
          <Tooltip content="Example copy the link">
            <button type="button" aria-label="Example copy" className="rds-ibtn">
              <Copy size={20} aria-hidden="true" />
            </button>
          </Tooltip>
        </Cell>
        <Cell label="icon button with a tooltip (star)">
          <Tooltip content="Example save to favourites">
            <button type="button" aria-label="Example star" className="rds-ibtn">
              <Star size={20} aria-hidden="true" />
            </button>
          </Tooltip>
        </Cell>
      </Section>
      <Section title="SkipLink: visible on focus only">
        <Cell label="skip link (press Tab)">
          <SkipLink href="#example-main">Example skip to content</SkipLink>
        </Cell>
      </Section>
    </>
  );
}

export function RecordHeaderPage() {
  return (
    <>
      <Section title="RecordHeader: back link, title with external link, tags, actions">
        <Cell label="with tags and actions">
          <div className="catalog__wide">
            <RecordHeader
              title="Example listing 12"
              back={{ label: 'Example listings', href: '#/record-header' }}
              tags={
                <>
                  <Tag type="blue">Example open</Tag>
                  <Tag type="gray">Example district 1</Tag>
                </>
              }
              external={{ label: 'Example source', href: 'https://example.com/12' }}
              actions={<Button kind="tertiary" size="md" onClick={noop}>Example edit</Button>}
            />
          </div>
        </Cell>
      </Section>
      <Section title="Toolbar: search grows, filters, Filter count and Clear filters">
        <Cell label="desktop: filters inline; phone: Filter button with count">
          <div className="catalog__wide">
            <ToolbarFilters />
          </div>
        </Cell>
      </Section>
    </>
  );
}

// Toolbar with three fixed filters, the active count and removable chips (filters move to a Sheet on phone).
export function ToolbarFilters() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [area, setArea] = useState('all');
  const [kind, setKind] = useState('all');
  const active = [status !== 'all' && { id: 'status', label: `Example status: ${status}`, onRemove: () => setStatus('all') }, area !== 'all' && { id: 'area', label: `Example area: ${area}`, onRemove: () => setArea('all') }, kind !== 'all' && { id: 'kind', label: `Example kind: ${kind}`, onRemove: () => setKind('all') }].filter(Boolean) as Array<{ id: string; label: string; onRemove: () => void }>;
  const clear = () => {
    setStatus('all');
    setArea('all');
    setKind('all');
  };
  return (
    <Toolbar
      search={{ value: query, onChange: setQuery, placeholder: 'Example search' }}
      filters={
        <div className="catalog__row">
          <label className="catalog__cell-label">
            Example status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All</option>
              <option value="open">open</option>
            </select>
          </label>
          <label className="catalog__cell-label">
            Example area
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="all">All</option>
              <option value="d1">district 1</option>
            </select>
          </label>
          <label className="catalog__cell-label">
            Example kind
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All</option>
              <option value="a">type A</option>
            </select>
          </label>
        </div>
      }
      filterCount={active.length}
      activeFilters={active}
      onClearFilters={active.length ? clear : undefined}
      actions={<Button size="md" kind="primary" onClick={noop}>Example add</Button>}
      count="Example 12 results"
    />
  );
}

export function PublicFramePage() {
  const [theme, setTheme] = useState<ThemeMode>('system');
  return (
    <>
      <Section title="PublicFrame: skip link, g100 top bar with the wordmark, footer">
        <Cell label="signed-out page (scroll inside the frame)">
          <div className="catalog__wide catalog__frame-box">
            <PublicFrame
              skipLabel="Example skip to content"
              brand={<img src="/brand/reika-logo-dark.png" alt="REIKA" className="rds-logo" />}
              footer="Example footer: help and terms"
            >
              <AuthCard
                logo={<img src="/brand/reika-logo-dark.png" alt="" className="rds-logo" />}
                title="Example sign in"
              >
                <p className="catalog__note">Example form fields go here.</p>
                <Button kind="primary" brand onClick={noop}>Example continue</Button>
              </AuthCard>
            </PublicFrame>
          </div>
        </Cell>
      </Section>
      <Section title="ThemeChoice: 3 x 44px segments, applies data-theme">
        <Cell label="theme choice">
          <ThemeChoice
            value={theme}
            onChange={setTheme}
            labels={{ legend: 'Example theme', system: 'Example system', light: 'Example light', dark: 'Example dark' }}
          />
        </Cell>
        <Cell label="language">
          <LanguageSelect value="vi" onChange={noop} label="Example language" />
        </Cell>
      </Section>
    </>
  );
}

export function StatesPage() {
  return (
    <>
      <Section title="StateBlock: success, error, expired, redirecting, empty">
        <Cell label="success">
          <StateBlock kind="success" title="Example saved" message="Example the change is stored." />
        </Cell>
        <Cell label="expired">
          <StateBlock kind="expired" title="Example session ended" message="Example sign in again." action={<Button kind="tertiary" size="sm" onClick={noop}>Example sign in</Button>} />
        </Cell>
        <Cell label="redirecting">
          <StateBlock kind="redirecting" title="Example moving you" message="Example to the bank page." />
        </Cell>
        <Cell label="empty">
          <StateBlock kind="empty" title="Example nothing yet" message="Example add the first item." />
        </Cell>
      </Section>
      <Section title="SyncIndicator: synced, queued, offline, error">
        <Cell label="synced">
          <SyncIndicator state={{ status: 'synced', lastSyncAt: new Date(), queued: 0, error: null }} />
        </Cell>
        <Cell label="queued">
          <SyncIndicator state={{ status: 'idle', lastSyncAt: null, queued: 3, error: null }} />
        </Cell>
        <Cell label="offline">
          <SyncIndicator state={{ status: 'offline', lastSyncAt: new Date(), queued: 2, error: null }} />
        </Cell>
        <Cell label="error">
          <SyncIndicator state={{ status: 'error', lastSyncAt: new Date(), queued: 0, error: 'Example error' }} />
        </Cell>
      </Section>
      <Section title="OutboxBanner, MaskedValue, LockedState">
        <Cell label="outbox">
          <OutboxBanner count={4} action={<Button kind="ghost" size="sm" onClick={noop}>Example retry</Button>} />
        </Cell>
        <Cell label="masked, no reveal">
          <MaskedValue value="0123456789" />
        </Cell>
        <Cell label="masked, reveal allowed">
          <MaskedValue value="0123456789" canReveal labels={{ show: 'Example show', hide: 'Example hide' }} />
        </Cell>
        <Cell label="locked">
          <LockedState title="Example needs the finance role" role="Role: Example finance" />
        </Cell>
      </Section>
    </>
  );
}
