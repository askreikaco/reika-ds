import { Fragment, useRef, useState, type ReactNode } from 'react';
import { Header, HeaderGlobalBar, SideNav, SideNavDivider, SideNavItems, SideNavLink, Tag, Theme } from '@carbon/react';
import { ArrowLeft, ChevronLeft, ChevronRight, OverflowMenuHorizontal, Switcher } from '@carbon/icons-react';
import { useIsDesktop, useIsPhone } from '../internal/useIsPhone.js';
import { DefaultLink, type LinkComponent } from '../internal/link.js';
import { ShellContext } from '../internal/shellContext.js';
import { readStored, writeStored } from '../internal/storage.js';
import { AppSwitcherModal } from './AppSwitcherModal.js';
import type {
  AppShellBack,
  AppShellContentTheme,
  AppShellLabels,
  AppShellNav,
  AppShellSideNav,
  AppShellSwitcher,
  IconComponent,
  NavItem,
} from './types.js';

export type {
  AppShellBack,
  AppShellContentTheme,
  AppShellLabels,
  AppShellNav,
  AppShellSideNav,
  AppShellSwitcher,
  IconComponent,
  NavGroup,
  NavItem,
  SwitcherApp,
  SwitcherBadge,
} from './types.js';

export interface AppShellProps {
  /** App name: header text on tablet and desktop. */
  appName: string;
  /** Optional icon before the app name. */
  appIcon?: IconComponent;
  /** Switcher: a header button that opens a modal listing the apps. Without it there is no button. */
  switcher?: AppShellSwitcher;
  /** Side nav (md and up) and phone bottom tabs. */
  nav: AppShellNav;
  /** id of the current nav item: it gets aria-current in both navigations. */
  currentId: string;
  /** Inner page: a back control. On phone it replaces the switcher button. Null or absent: none. */
  back?: AppShellBack | null;
  /** Phone only: the page title, shown centred in the header bar (max half the width, ellipsised). */
  title?: string;
  /** Phone: keep the switcher button visible when a Back control is shown (switcher, then back). Default true. */
  phoneSwitcherWithBack?: boolean;
  /** Header right side after the global bar (theme or account control, sign-in button). */
  headerEnd?: ReactNode;
  /** Hides the bottom tabs on phone (full-screen task flows). */
  taskMode?: boolean;
  /** Side nav behaviour. Default: collapsible, state by width. */
  sideNav?: AppShellSideNav;
  /** Side nav footer content above the collapse row (account, sign-out rows). Same role as slot="footer" in rds-app-frame. */
  sideNavFooter?: ReactNode;
  /** Content area theme. The header is always g100. Default white. */
  theme?: AppShellContentTheme;
  /** Renders every link of the shell. Default: a plain anchor. */
  linkAs?: LinkComponent;
  /** Built-in strings, English by default. */
  labels?: AppShellLabels;
  children?: ReactNode;
}

const DEFAULT_LABELS: Required<AppShellLabels> = {
  mainNav: 'Main navigation',
  switchApp: 'Switch app',
  apps: 'Apps',
  back: 'Back',
  collapse: 'Collapse navigation',
  expand: 'Expand navigation',
  more: 'More',
  dot: 'Has updates',
  badgeOpen: 'Open',
  badgeAdmin: 'Admin',
  badgeBeta: 'Beta',
};

const MAX_TABS = 4;
const ICON_TAB = 20;
const ICON_SIDE = 16;
const STORAGE_EXPANDED = 'expanded';
const STORAGE_RAIL = 'rail';

type SidePref = typeof STORAGE_EXPANDED | typeof STORAGE_RAIL;

function parsePref(value: string | null): SidePref | null {
  return value === STORAGE_EXPANDED || value === STORAGE_RAIL ? value : null;
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// Nothing to do is nothing to show: 0 is no badge.
const hasBadge = ({ badge }: NavItem) => badge !== undefined && badge !== 0;

// Icon with the dot and count anchored to its top-end corner. The wrapper is the anchor for both.
function IconWrap({ item, dotLabel, size }: { item: NavItem; dotLabel: string; size: number }) {
  const Icon = item.icon;
  return (
    <span className="rds-app-shell__icon-wrap">
      {Icon ? <Icon size={size} aria-hidden="true" className="rds-app-shell__icon" /> : null}
      {hasBadge(item) ? (
        <span className="rds-app-shell__icon-badge">
          <Tag size="sm" type="red">
            {String(item.badge)}
          </Tag>
        </span>
      ) : null}
      {item.dot ? <span className="rds-app-shell__dot" aria-hidden="true" /> : null}
      {item.dot ? <span className="rds-app-shell__sr">{dotLabel}</span> : null}
    </span>
  );
}

// Side nav item: Carbon SideNavLink rendered through linkAs (its `as`).
function SideItem({ item, current, linkAs, dotLabel }: { item: NavItem; current: boolean; linkAs: LinkComponent; dotLabel: string }) {
  const Icon = item.icon;
  const renderIcon = Icon
    ? () => (
        <span className="rds-app-shell__icon-wrap">
          <Icon size={ICON_SIDE} aria-hidden="true" />
          {item.dot ? <span className="rds-app-shell__dot" aria-hidden="true" /> : null}
          {item.dot ? <span className="rds-app-shell__sr">{dotLabel}</span> : null}
        </span>
      )
    : undefined;
  return (
    <SideNavLink
      as={linkAs}
      href={item.href}
      renderIcon={renderIcon}
      isActive={current}
      aria-current={current ? 'page' : undefined}
      className="rds-app-shell__side-link"
    >
      {item.label}
      {hasBadge(item) ? (
        <span className="rds-app-shell__side-badge">
          <Tag size="sm" type="red">
            {String(item.badge)}
          </Tag>
        </span>
      ) : null}
      {item.dot && !Icon ? (
        <>
          <span className="rds-app-shell__dot" aria-hidden="true" />
          <span className="rds-app-shell__sr">{dotLabel}</span>
        </>
      ) : null}
    </SideNavLink>
  );
}

// Phone bottom tab: icon with its count and dot, then the label. Current tab: top bar and aria-current.
function TabLink({ item, current, linkAs: Link, dotLabel }: { item: NavItem; current: boolean; linkAs: LinkComponent; dotLabel: string }) {
  return (
    <Link
      href={item.href}
      className={cx('rds-app-shell__tab', current && 'rds-app-shell__tab--current')}
      aria-current={current ? 'page' : undefined}
      title={item.label}
    >
      <IconWrap item={item} dotLabel={dotLabel} size={ICON_TAB} />
      <span className="rds-app-shell__tab-label">{item.label}</span>
    </Link>
  );
}

function BackControl({ back, label, linkAs: Link }: { back: AppShellBack; label: string; linkAs: LinkComponent }) {
  if (back.href !== undefined) {
    return (
      <Link href={back.href} className="rds-app-shell__back" aria-label={label} title={label}>
        <ArrowLeft size={20} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <button type="button" className="rds-app-shell__back" aria-label={label} title={label} onClick={back.onClick}>
      <ArrowLeft size={20} aria-hidden="true" />
    </button>
  );
}

// Header, side nav (md and up), phone bottom tabs and the content area of one app.
// Phone (below 42rem): header with the title, then a bottom tab bar. Tablet (42rem) and up: a side nav,
// a rail by default below 66rem and expanded from 66rem, collapsed or expanded with the pinned footer row.
export function AppShell({
  appName,
  appIcon: AppIcon,
  switcher,
  nav,
  currentId,
  back,
  title,
  headerEnd,
  taskMode = false,
  sideNav,
  sideNavFooter,
  phoneSwitcherWithBack = true,
  theme = 'white',
  linkAs = DefaultLink,
  labels,
  children,
}: AppShellProps) {
  const L = { ...DEFAULT_LABELS, ...labels };
  const phone = useIsPhone();
  const desktop = useIsDesktop();
  const collapsible = sideNav?.collapsible ?? true;
  const persistKey = sideNav?.persistKey;
  const [pref, setPref] = useState<SidePref | null>(() => parsePref(readStored(persistKey)));
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switchRef = useRef<HTMLButtonElement>(null);

  // Expanded unless the user chose a rail. Not collapsible: expanded from desktop, rail below.
  const expanded = collapsible ? (pref ?? (desktop ? STORAGE_EXPANDED : STORAGE_RAIL)) === STORAGE_EXPANDED : desktop;

  const toggleSide = () => {
    const next: SidePref = expanded ? STORAGE_RAIL : STORAGE_EXPANDED;
    writeStored(persistKey, next);
    setPref(next);
  };

  const closeSwitcher = () => {
    setSwitcherOpen(false);
    switchRef.current?.focus();
  };

  const tabs = (nav.tabs ?? []).slice(0, MAX_TABS);
  const more = nav.more ? { ...nav.more, label: nav.more.label ?? L.more } : undefined;
  const showTabs = phone && !taskMode && tabs.length + (more ? 1 : 0) >= 2;
  const showBack = back && (phone || !back.phoneOnly);
  const showSwitch = Boolean(switcher) && (!(phone && back) || phoneSwitcherWithBack);

  return (
    <ShellContext.Provider value={{ phoneTitleInBar: Boolean(title) }}>
      <Theme theme={theme} className={cx('rds-app-shell', showTabs && 'rds-app-shell--tabs')}>
        <Theme theme="g100">
          <Header aria-label={appName} className="rds-app-shell__header">
            {showSwitch && switcher ? (
              <button
                ref={switchRef}
                type="button"
                className="rds-app-shell__switch"
                aria-label={L.switchApp}
                aria-haspopup="dialog"
                aria-expanded={switcherOpen}
                title={L.switchApp}
                onClick={() => setSwitcherOpen(true)}
              >
                <Switcher size={20} aria-hidden="true" />
              </button>
            ) : null}
            {back && showBack ? <BackControl back={back} label={back.label ?? L.back} linkAs={linkAs} /> : null}
            {AppIcon ? <AppIcon size={20} aria-hidden="true" className="rds-app-shell__app-icon" /> : null}
            <span className="rds-app-shell__name">{appName}</span>
            {phone && title ? <span className="rds-app-shell__title">{title}</span> : null}
            {headerEnd ? <HeaderGlobalBar className="rds-app-shell__header-end">{headerEnd}</HeaderGlobalBar> : null}
          </Header>
        </Theme>

        {!phone ? (
          <SideNav
            aria-label={L.mainNav}
            expanded={expanded}
            isRail={!expanded}
            isChildOfHeader={false}
            isFixedNav
            className={cx('rds-app-shell__sidenav', !expanded && 'rds-app-shell__sidenav--rail')}
          >
            <SideNavItems>
              {nav.groups.map((group, index) => (
                <Fragment key={group.id}>
                  {group.label ? (
                    <li role="presentation" className="rds-app-shell__group-title">
                      {group.label}
                    </li>
                  ) : index > 0 ? (
                    <SideNavDivider />
                  ) : null}
                  {group.items.map((item) => (
                    <SideItem key={item.id} item={item} current={item.id === currentId} linkAs={linkAs} dotLabel={L.dot} />
                  ))}
                </Fragment>
              ))}
            </SideNavItems>
            {sideNavFooter ? <div className="rds-app-shell__side-footer">{sideNavFooter}</div> : null}
            {collapsible ? (
              <div className="rds-app-shell__sidenav-footer">
                <button
                  type="button"
                  className="rds-app-shell__sidenav-toggle"
                  aria-label={expanded ? L.collapse : L.expand}
                  aria-expanded={expanded}
                  onClick={toggleSide}
                >
                  {expanded ? <ChevronLeft size={ICON_SIDE} aria-hidden="true" /> : <ChevronRight size={ICON_SIDE} aria-hidden="true" />}
                  {expanded ? <span className="rds-app-shell__sidenav-toggle-text">{L.collapse}</span> : null}
                </button>
              </div>
            ) : null}
          </SideNav>
        ) : null}

        {showTabs ? (
          <nav className="rds-app-shell__tabbar" aria-label={L.mainNav}>
            <ul className="rds-app-shell__tabs">
              {tabs.map((item) => (
                <li key={item.id} className="rds-app-shell__tab-item">
                  <TabLink item={item} current={item.id === currentId} linkAs={linkAs} dotLabel={L.dot} />
                </li>
              ))}
              {more ? (
                <li className="rds-app-shell__tab-item">
                  <TabLink item={{ ...more, icon: more.icon ?? OverflowMenuHorizontal }} current={Boolean(nav.moreActive)} linkAs={linkAs} dotLabel={L.dot} />
                </li>
              ) : null}
            </ul>
          </nav>
        ) : null}

        <main className={cx('rds-app-shell__main', !expanded && 'rds-app-shell__main--rail')}>
          {children}
        </main>

        {switcherOpen && switcher ? (
          <AppSwitcherModal
            switcher={switcher}
            linkAs={linkAs}
            labels={{ apps: L.apps, badgeOpen: L.badgeOpen, badgeAdmin: L.badgeAdmin, badgeBeta: L.badgeBeta }}
            onClose={closeSwitcher}
          />
        ) : null}
      </Theme>
    </ShellContext.Provider>
  );
}
