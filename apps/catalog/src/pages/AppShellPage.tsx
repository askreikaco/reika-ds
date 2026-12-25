import { useState, type ReactNode } from 'react';
import { ContentSwitcher, Switch } from '@carbon/react';
import { Calendar, Chat, Document, Home, Settings, Task } from '@carbon/icons-react';
import { AppShell, PageHeader, type AppShellNav, type AppShellSwitcher } from '@reika-ds/react';
import { Cell, Section } from './shared';

const nav: AppShellNav = {
  groups: [
    { id: 'work', label: 'Work', items: [
      { id: 'home', label: 'Home', href: '#/app-shell', icon: Home },
      { id: 'tasks', label: 'Tasks', href: '#/app-shell', icon: Task, badge: 4 },
    ] },
    { id: 'library', label: 'Library', items: [
      { id: 'docs', label: 'Docs', href: '#/app-shell', icon: Document, dot: true },
      { id: 'calendar', label: 'Calendar', href: '#/app-shell', icon: Calendar },
      { id: 'chat', label: 'Chat', href: '#/app-shell', icon: Chat, badge: 0 },
    ] },
    { id: 'account', label: 'Account', items: [{ id: 'settings', label: 'Settings', href: '#/app-shell', icon: Settings }] },
  ],
  tabs: [
    { id: 'home', label: 'Home', href: '#/app-shell', icon: Home },
    { id: 'tasks', label: 'Tasks', href: '#/app-shell', icon: Task, badge: 4 },
    { id: 'docs', label: 'Docs', href: '#/app-shell', icon: Document, dot: true },
    { id: 'calendar', label: 'Calendar', href: '#/app-shell', icon: Calendar },
  ],
  more: { id: 'more', label: 'More', href: '#/app-shell', icon: Settings },
  moreActive: false,
};

const switcher: AppShellSwitcher = {
  currentId: 'one',
  apps: [
    { id: 'one', label: 'Example one', subtitle: 'This app', href: '#/app-shell', badge: 'open' },
    { id: 'two', label: 'Example two', subtitle: 'Admin only', href: '#/app-shell', badge: 'admin' },
    { id: 'three', label: 'Example three', href: 'https://example.test/', external: true, badge: 'beta' },
  ],
  signIn: { label: 'Example sign in', href: '#/app-shell' },
};

// The demo shell: the same markup at any width. Rendered inside an iframe by the page below (?frame=1&demo=shell),
// so the viewport media queries see the frame width.
export function ShellDemo({ children }: { children?: ReactNode }) {
  return (
    <AppShell
      appName="Example app"
      switcher={switcher}
      nav={nav}
      currentId="tasks"
      title="Example page"
      headerEnd={<span className="catalog__note">Header end</span>}
    >
      {children ?? <>
      <PageHeader
        title="Example page"
        subtitle="The page title is in the header bar on phone and here on tablet and desktop."
        breadcrumb={[{ label: 'Example root', href: '#/app-shell' }, { label: 'Example page', href: '#/app-shell' }]}
      />
      <p className="catalog__note">Example content</p>
      </>}
    </AppShell>
  );
}


// Plain HTML markup for pages without React (the REIKA Bot dashboard). The md switch is CSS only.
const PLAIN_HTML = `<div class="rds-app-shell cds--white rds-app-shell--tabs">
  <header class="cds--header rds-app-shell__header" aria-label="Example app">
    <button type="button" class="rds-app-shell__switch" aria-label="Switch app" aria-haspopup="dialog" aria-expanded="false">
      <svg width="20" height="20" aria-hidden="true"><!-- switcher icon --></svg>
    </button>
    <span class="rds-app-shell__name">Example app</span>
    <span class="rds-app-shell__title">Example page</span>
    <div class="cds--header__global rds-app-shell__header-end"><!-- header actions --></div>
  </header>

  <nav class="cds--side-nav rds-app-shell__sidenav" aria-label="Main navigation">
    <ul class="cds--side-nav__items">
      <li role="presentation" class="rds-app-shell__group-title">Work</li>
      <li><a class="cds--side-nav__link" href="#/tasks" aria-current="page">Tasks</a></li>
      <li><a class="cds--side-nav__link" href="#/docs">Docs <span class="rds-app-shell__side-badge"><span class="cds--tag cds--tag--red cds--tag--sm">4</span></span></a></li>
    </ul>
    <div class="rds-app-shell__sidenav-footer">
      <button type="button" class="rds-app-shell__sidenav-toggle" aria-label="Collapse navigation" aria-expanded="true">
        <svg width="16" height="16" aria-hidden="true"><!-- chevron --></svg>
        <span class="rds-app-shell__sidenav-toggle-text">Collapse navigation</span>
      </button>
    </div>
  </nav>

  <nav class="rds-app-shell__tabbar" aria-label="Main navigation">
    <ul class="rds-app-shell__tabs">
      <li class="rds-app-shell__tab-item">
        <a class="rds-app-shell__tab rds-app-shell__tab--current" href="#/tasks" aria-current="page" title="Tasks">
          <span class="rds-app-shell__icon-wrap"><svg width="20" height="20" aria-hidden="true"><!-- icon --></svg></span>
          <span class="rds-app-shell__tab-label">Tasks</span>
        </a>
      </li>
      <li class="rds-app-shell__tab-item">
        <a class="rds-app-shell__tab" href="#/docs" title="Docs">
          <span class="rds-app-shell__icon-wrap"><svg width="20" height="20" aria-hidden="true"><!-- icon --></svg><span class="rds-app-shell__dot" aria-hidden="true"></span><span class="rds-app-shell__sr">Has updates</span></span>
          <span class="rds-app-shell__tab-label">Docs</span>
        </a>
      </li>
    </ul>
  </nav>

  <main class="rds-app-shell__main">
    <!-- page content -->
  </main>
</div>
`;

const WIDTHS = [
  { id: 'phone', label: 'Phone (375)', px: 375 },
  { id: 'tablet', label: 'Tablet (768)', px: 768 },
  { id: 'desktop', label: 'Desktop (1280)', px: 1280 },
] as const;

export function AppShellPage() {
  const [index, setIndex] = useState(0);
  const width = WIDTHS[index];
  return (
    <>
      <Section title="Live shell: phone, tablet and desktop">
        <Cell label={`${width.label} frame`}>
          <ContentSwitcher size="sm" selectedIndex={index} onChange={({ index: next }) => setIndex(next ?? 0)} aria-label="Viewport">
            {WIDTHS.map((w) => (
              <Switch key={w.id} name={w.id} text={w.label} />
            ))}
          </ContentSwitcher>
          <iframe
            title={`AppShell at ${width.px}px`}
            src="?frame=1&demo=shell#/app-shell"
            width={width.px}
            height={640}
            className="catalog__demo-frame"
          />
        </Cell>
      </Section>
      <Section title="Plain HTML (no React)">
        <Cell label="markup (styles CSS only; md switch is CSS)">
          <pre className="catalog__code">{PLAIN_HTML}</pre>
        </Cell>
      </Section>
      <Section title="Usage">
        <Cell label="props">
          <pre className="catalog__code">{`<AppShell
  appName="Example app"
  switcher={{ apps, currentId: 'one', signIn }}
  nav={{ groups, tabs, more, moreActive }}
  currentId="tasks"
  back={{ href: '#/up', phoneOnly: true }}
  title="Page"
  sideNav={{ persistKey: 'example.nav' }}
  linkAs={RouterLink}
>
  <PageHeader title="Page" linkAs={RouterLink} />
</AppShell>`}</pre>
        </Cell>
      </Section>
    </>
  );
}
