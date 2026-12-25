import { type AnchorHTMLAttributes, forwardRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Calendar, Chat, Document, Home, Settings, Task } from '@carbon/icons-react';
import { AppShell, type AppShellNav, type AppShellSwitcher } from './AppShell.js';
import type { LinkComponent } from '../internal/link.js';
import { setViewport } from '../../test/viewport.js';

const home = { id: 'home', label: 'Example home', href: '/home', icon: Home };
const tasks = { id: 'tasks', label: 'Example tasks', href: '/tasks', icon: Task, badge: 4 };
const docs = { id: 'docs', label: 'Example docs', href: '/docs', icon: Document, dot: true };
const calendar = { id: 'calendar', label: 'Example calendar', href: '/calendar', icon: Calendar };
const chat = { id: 'chat', label: 'Example chat', href: '/chat', icon: Chat, badge: 0 };
const settings = { id: 'settings', label: 'Example settings', href: '/settings', icon: Settings };
const extra = { id: 'extra', label: 'Example extra', href: '/extra' };

const nav: AppShellNav = {
  groups: [
    { id: 'work', label: 'Work', items: [home, tasks] },
    { id: 'library', label: 'Library', items: [docs, calendar] },
    { id: 'more', items: [chat] },
    { id: 'account', label: 'Account', items: [settings, extra] },
  ],
  tabs: [home, tasks, docs, calendar],
  more: { id: 'more-tab', href: '/more' },
};

const switcher: AppShellSwitcher = {
  currentId: 'one',
  apps: [
    { id: 'one', label: 'Example one', subtitle: 'Current app', href: '/one', badge: 'open' },
    { id: 'two', label: 'Example two', href: '/two', badge: 'admin' },
    { id: 'three', label: 'Example three', href: 'https://example.test/three', external: true, badge: 'Beta' },
  ],
  signIn: { label: 'Example sign in', href: '/sign-in' },
};

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('AppShell on phone', () => {
  beforeEach(() => setViewport('phone'));

  it('bottom tabs: up to four nav tabs, then More as the fifth', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    const tabs = within(screen.getByRole('navigation', { name: 'Main navigation' })).getAllByRole('link');
    expect(tabs.map((tab) => tab.querySelector('.rds-app-shell__tab-label')?.textContent)).toEqual([
      'Example home',
      'Example tasks',
      'Example docs',
      'Example calendar',
      'More',
    ]);
  });

  it('More tab takes its label from labels.more when the item has none, and is lit by moreActive', () => {
    const { container } = render(<AppShell appName="Example app" nav={{ ...nav, moreActive: true }} currentId="chat">Example content</AppShell>);
    const more = screen.getByRole('link', { name: /More/ });
    expect(more).toHaveClass('rds-app-shell__tab--current');
    expect(more).toHaveAttribute('aria-current', 'page');
    expect(container.querySelectorAll('.rds-app-shell__tab--current')).toHaveLength(1);
  });

  it('marks the current nav item with aria-current on its bottom tab', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="tasks">Example content</AppShell>);
    expect(screen.getByRole('link', { name: /Example tasks/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Example home/ })).not.toHaveAttribute('aria-current');
  });

  it('badge renders a count Tag and dot renders an indicator with screen-reader text', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(screen.getByRole('link', { name: /Example tasks/ })).toHaveTextContent('4');
    expect(container.querySelectorAll('.rds-app-shell__dot')).toHaveLength(1);
    expect(screen.getByText('Has updates')).toBeInTheDocument();
  });

  it.each(['phone', 'desktop'] as const)('%s: a badge of 0 is not shown', (viewport) => {
    setViewport(viewport);
    const items = [home, tasks, chat];
    const { container } = render(<AppShell appName="Example app" nav={{ groups: [{ id: 'all', label: 'All', items }], tabs: items }} currentId="home">Example content</AppShell>);
    const badges = container.querySelectorAll(viewport === 'phone' ? '.rds-app-shell__tabbar .rds-app-shell__icon-badge' : '.rds-app-shell__side-badge');
    expect([...badges].map((badge) => badge.textContent)).toEqual(['4']);
  });

  it('taskMode hides the bottom tabs', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home" taskMode>Example content</AppShell>);
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull();
  });

  it('a single tab (one item, no More) shows no bottom tabs', () => {
    render(<AppShell appName="Example app" nav={{ groups: nav.groups, tabs: [home] }} currentId="home">Example content</AppShell>);
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull();
  });

  it('no side nav on phone', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(container.querySelector('.rds-app-shell__sidenav')).toBeNull();
  });

  it('back keeps the switcher button (phoneSwitcherWithBack default) and the title is in the bar', () => {
    const { container } = render(
      <AppShell appName="Example app" nav={nav} currentId="home" switcher={switcher} back={{ href: '/up', label: 'Example back' }} title="Example page">
        Example content
      </AppShell>,
    );
    expect(screen.getByRole('button', { name: 'Switch app' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Example back' })).toHaveAttribute('href', '/up');
    expect(container.querySelector('.rds-app-shell__title')).toHaveTextContent('Example page');
  });

  it('back without a label uses labels.back', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home" back={{ onClick: vi.fn() }} labels={{ back: 'Example return' }}>Example content</AppShell>);
    expect(screen.getByRole('button', { name: 'Example return' })).toBeInTheDocument();
  });

  it('phoneOnly back is hidden on tablet and desktop', () => {
    setViewport('desktop');
    render(<AppShell appName="Example app" nav={nav} currentId="home" switcher={switcher} back={{ href: '/up', phoneOnly: true }}>Example content</AppShell>);
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Switch app' })).toBeInTheDocument();
  });

  it('labels replace the navigation name', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home" labels={{ mainNav: 'Example primary' }}>Example content</AppShell>);
    expect(screen.getByRole('navigation', { name: 'Example primary' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull();
  });
});

describe('AppShell switcher modal', () => {
  beforeEach(() => setViewport('desktop'));

  it('lists the apps with badges, the current app is aria-current, and the sign-in row is last', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home" switcher={switcher}>Example content</AppShell>);
    fireEvent.click(screen.getByRole('button', { name: 'Switch app' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Apps')).toBeInTheDocument();
    const one = within(dialog).getByRole('link', { name: /Example one/ });
    expect(one).toHaveAttribute('aria-current', 'page');
    expect(one).toHaveTextContent('Open');
    expect(within(dialog).getByRole('link', { name: /Example two/ })).toHaveTextContent('Admin');
    expect(within(dialog).getByRole('link', { name: 'Example sign in' })).toHaveAttribute('href', '/sign-in');
  });

  it('an external app opens in a new tab and a custom badge shows its text', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home" switcher={switcher}>Example content</AppShell>);
    fireEvent.click(screen.getByRole('button', { name: 'Switch app' }));
    const external = screen.getByRole('link', { name: /Example three/ });
    expect(external).toHaveAttribute('target', '_blank');
    expect(external).toHaveAttribute('rel', 'noopener noreferrer');
    expect(external).toHaveTextContent('Beta');
  });

  it('without switcher there is no switch button and the app name is plain text', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(screen.queryByRole('button', { name: 'Switch app' })).toBeNull();
    expect(document.querySelector('.rds-app-shell__name')).toHaveTextContent('Example app');
  });
});

describe('AppShell on tablet', () => {
  beforeEach(() => setViewport('tablet'));

  it('side nav is a rail by default and the footer row expands it', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    const side = () => container.querySelector('.rds-app-shell__sidenav');
    expect(side()).toHaveClass('rds-app-shell__sidenav--rail');
    fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    expect(side()).not.toHaveClass('rds-app-shell__sidenav--rail');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse navigation' }));
    expect(side()).toHaveClass('rds-app-shell__sidenav--rail');
  });

  it('persistKey stores the chosen state and a later mount reads it', () => {
    const first = render(<AppShell appName="Example app" nav={nav} currentId="home" sideNav={{ persistKey: 'example.nav' }}>Example content</AppShell>);
    fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    expect(window.localStorage.getItem('example.nav')).toBe('expanded');
    first.unmount();
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home" sideNav={{ persistKey: 'example.nav' }}>Example content</AppShell>);
    expect(container.querySelector('.rds-app-shell__sidenav')).not.toHaveClass('rds-app-shell__sidenav--rail');
  });

  it('no side nav footer when collapsible is false', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home" sideNav={{ collapsible: false }}>Example content</AppShell>);
    expect(container.querySelector('.rds-app-shell__sidenav-footer')).toBeNull();
  });

  it('content gets the rail offset class', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(container.querySelector('.rds-app-shell__main')).toHaveClass('rds-app-shell__main--rail');
  });
});

describe('AppShell on desktop', () => {
  beforeEach(() => setViewport('desktop'));

  it('side nav is expanded by default and lists every item grouped, with no bottom tabs', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    const side = container.querySelector('.rds-app-shell__sidenav') as HTMLElement;
    expect(side).not.toHaveClass('rds-app-shell__sidenav--rail');
    expect(within(side).getAllByRole('link')).toHaveLength(7);
    expect(within(side).getByText('Work', { selector: '.rds-app-shell__group-title' })).toBeInTheDocument();
    expect(within(side).getByText('Account', { selector: '.rds-app-shell__group-title' })).toBeInTheDocument();
    expect(container.querySelector('.rds-app-shell__tabbar')).toBeNull();
    expect(container.querySelector('.rds-app-shell__main--rail')).toBeNull();
  });

  it('the footer collapses the side nav and the toggle reports aria-expanded', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    const toggle = screen.getByRole('button', { name: 'Collapse navigation' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(container.querySelector('.rds-app-shell__sidenav')).toHaveClass('rds-app-shell__sidenav--rail');
    expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('marks the current side nav item with aria-current', () => {
    render(<AppShell appName="Example app" nav={nav} currentId="docs">Example content</AppShell>);
    expect(screen.getByRole('link', { name: /Example docs/ })).toHaveAttribute('aria-current', 'page');
  });

  it('dot is anchored to the icon wrapper in the side nav', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    const dot = container.querySelector('.rds-app-shell__sidenav .rds-app-shell__dot');
    expect(dot?.parentElement).toHaveClass('rds-app-shell__icon-wrap');
    expect(dot?.parentElement?.querySelector('svg')).not.toBeNull();
  });

  it('linkAs renders every link of the shell', () => {
    const Custom = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(({ children, ...rest }, ref) => (
      <a ref={ref} data-custom="yes" {...rest}>
        {children}
      </a>
    ));
    const linkAs = Custom as unknown as LinkComponent;
    const { container } = render(
      <AppShell appName="Example app" nav={nav} currentId="home" linkAs={linkAs} switcher={switcher} back={{ href: '/up', label: 'Example back' }}>
        Example content
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Switch app' }));
    const customLinks = container.querySelectorAll('[data-custom]');
    expect(customLinks.length).toBeGreaterThan(6);
    expect(screen.getByRole('link', { name: /Example one/ })).toHaveAttribute('data-custom', 'yes');
    expect(screen.getByRole('link', { name: 'Example back' })).toHaveAttribute('data-custom', 'yes');
    // The external row stays a plain anchor.
    expect(screen.getByRole('link', { name: /Example three/ })).not.toHaveAttribute('data-custom');
  });

  it('children render in the main area', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(container.querySelector('main.rds-app-shell__main')).toHaveTextContent('Example content');
  });
});

describe('AppShell side-nav footer (sideNavFooter)', () => {
  beforeEach(() => setViewport('desktop'));
  afterEach(() => cleanup());

  it('renders sideNavFooter above the collapse row inside the side nav', () => {
    const { container } = render(
      <AppShell appName="Example app" nav={nav} currentId="home" sideNavFooter={<button type="button">Example account</button>}>
        Example content
      </AppShell>,
    );
    const footer = container.querySelector('.rds-app-shell__side-footer');
    const toggleRow = container.querySelector('.rds-app-shell__sidenav-footer');
    expect(footer).not.toBeNull();
    expect(footer?.textContent).toBe('Example account');
    expect(footer?.closest('.rds-app-shell__sidenav')).not.toBeNull();
    expect(footer && toggleRow && footer.compareDocumentPosition(toggleRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders no footer block without sideNavFooter', () => {
    const { container } = render(<AppShell appName="Example app" nav={nav} currentId="home">Example content</AppShell>);
    expect(container.querySelector('.rds-app-shell__side-footer')).toBeNull();
  });
});

describe('AppShell phone header: switcher with back, centred title', () => {
  beforeEach(() => setViewport('phone'));
  afterEach(() => cleanup());

  it('shows the switcher before the back control when both are present on phone (default)', () => {
    const { container } = render(
      <AppShell appName="Example app" nav={nav} currentId="home" switcher={switcher} back={{ href: '/home', label: 'Example back' }}>
        Example content
      </AppShell>,
    );
    const header = container.querySelector('.rds-app-shell__header') as HTMLElement;
    const switchBtn = header.querySelector('.rds-app-shell__switch');
    const back = header.querySelector('.rds-app-shell__back');
    expect(switchBtn).not.toBeNull();
    expect(back).not.toBeNull();
    expect(switchBtn && back && switchBtn.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('hides the switcher with phoneSwitcherWithBack={false}', () => {
    const { container } = render(
      <AppShell
        appName="Example app"
        nav={nav}
        currentId="home"
        switcher={switcher}
        back={{ href: '/home', label: 'Example back' }}
        phoneSwitcherWithBack={false}
      >
        Example content
      </AppShell>,
    );
    expect(container.querySelector('.rds-app-shell__switch')).toBeNull();
    expect(container.querySelector('.rds-app-shell__back')).not.toBeNull();
  });
});
