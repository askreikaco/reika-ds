import type { ComponentType } from 'react';
import type { LinkComponent } from '../internal/link.js';

export type { LinkComponent, ShellLinkProps } from '../internal/link.js';

// Carbon icon components (@carbon/icons-react) take a size and a class name.
export type IconComponent = ComponentType<{ size?: number | string; className?: string }>;

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: IconComponent;
  /** Count shown as a small red Tag. Shown when set (0 included). */
  badge?: number;
  /** Small indicator for "something new". */
  dot?: boolean;
}

export interface NavGroup {
  id: string;
  /** Side nav heading. Groups without a label are separated by a divider. */
  label?: string;
  items: NavItem[];
}

export interface AppShellNav {
  /** Side nav (md and up). Every item is listed here, grouped. */
  groups: NavGroup[];
  /** Phone bottom tabs. At most four are shown; the More tab takes the fifth slot. */
  tabs?: NavItem[];
  /** Phone bottom tab after `tabs`. Its label falls back to labels.more. */
  more?: Omit<NavItem, 'label'> & { label?: string };
  /** True when the current page is in the More set: lights the More tab. */
  moreActive?: boolean;
}

/** Badge on a switcher row: the three built-in kinds, or any other text (shown in a grey Tag). */
export type SwitcherBadge = 'open' | 'admin' | 'beta' | (string & {});

export interface SwitcherApp {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  icon?: IconComponent;
  badge?: SwitcherBadge;
  /** Opens in a new tab with a plain anchor (not linkAs). */
  external?: boolean;
}

export interface AppShellSwitcher {
  apps: SwitcherApp[];
  /** id of the app this shell belongs to: its row is marked current. */
  currentId: string;
  /** Signed-out viewers: a sign-in row at the foot of the list. An absolute URL opens as a plain anchor. */
  signIn?: { label: string; href: string };
}

export type AppShellBack =
  | { href: string; onClick?: never; label?: string; phoneOnly?: boolean }
  | { onClick: () => void; href?: never; label?: string; phoneOnly?: boolean };

export interface AppShellSideNav {
  /** Default true: a pinned footer row collapses and expands the side nav. */
  collapsible?: boolean;
  /** localStorage key for the chosen state. Without it the choice lasts for the page view only. */
  persistKey?: string;
}

/** Colour theme of the content area. The header is always g100. */
export type AppShellContentTheme = 'white' | 'g10' | 'g90' | 'g100';

export interface AppShellLabels {
  /** Accessible name of the main navigation (side nav and bottom tabs). */
  mainNav?: string;
  /** Accessible name of the app switcher button. */
  switchApp?: string;
  /** Heading of the app switcher modal. */
  apps?: string;
  /** Back link text, and its accessible name when back has no label. */
  back?: string;
  /** Footer row text and name while the side nav is expanded. */
  collapse?: string;
  /** Footer row text and name while the side nav is a rail. */
  expand?: string;
  /** Text of the More tab when the More item has no label. */
  more?: string;
  /** Screen-reader text for the dot indicator. */
  dot?: string;
  badgeOpen?: string;
  badgeAdmin?: string;
  badgeBeta?: string;
}

