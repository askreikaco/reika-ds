# reika-ds
REIKA design system. Built on IBM Carbon (npm dependency, not a fork): tokens, styles, utility classes for Carbon gaps, React components and page templates shared by REIKA apps. App differences are themes (token overrides).

Status: setting up. Plan: packages/tokens, packages/styles, packages/react, packages/web, apps/catalog.

`packages/web`: HTML-string helpers + CSS for apps without React (list item, section, toolbar, tag, icon button, menu, sheet, timeline item, empty state). See packages/web/README.md.

App template (copy to start a REIKA app): [templates/app](templates/app/README.md).

## Install

No registry account or token needed. Install from the GitHub release tarballs (v0.4.0):

```sh
npm i https://github.com/askreikaco/reika-ds/releases/download/v0.4.0/reika-ds-react-0.4.0.tgz \
      https://github.com/askreikaco/reika-ds/releases/download/v0.4.0/reika-ds-styles-0.4.0.tgz \
      https://github.com/askreikaco/reika-ds/releases/download/v0.4.0/reika-ds-tokens-0.4.0.tgz
```

Each tarball's internal dependencies point at the matching release asset, so the URLs above resolve without npm registry access. `SHA256SUMS` is attached to each release. Publishing to the npm registry is planned for later.

## Using with an app that already has Carbon

If the app already loads Carbon's base CSS, do not import `reika-ds.css`: it carries a second Carbon base and theme. Import the component and utility entries only:

```js
import '@reika-ds/styles/dist/reika-ds.components.css';
import '@reika-ds/styles/dist/reika-ds.utilities.css';
```

- `reika-ds.components.css`: `rds-*` component styles. No Carbon base, no theme rules, no utilities.
- `reika-ds.utilities.css`: `rk-*` utilities only.
- `reika-ds.css`: Carbon base, theme, utilities and components, for an app with no Carbon of its own.

Each entry also ships as `.min.css`. The React components need `react` 18.3.1 and `react-dom` 18.3.1 installed by the app (peer dependencies). A fresh project must add them explicitly:

```sh
npm i react@18.3.1 react-dom@18.3.1
```

## Router links (`linkAs`)

`ListRow` and `Card` (with `href`) render a plain `<a>` by default. To navigate client-side, pass an element with `linkAs`. The library does not import any router: write a small adapter in the app. React Router's `Link` takes `to`, not `href`, so the adapter maps it:

```jsx
import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

const RouterLink = forwardRef(({ href, ...rest }, ref) => <Link ref={ref} to={href} {...rest} />);

<ListRow title="Example row" href="/rules/1" linkAs={RouterLink} />
```

`linkAs` receives the same class names, `href` and children as the default `<a>`. Without it the output is unchanged.

## App shell (`AppShell`, `PageHeader`, More list)

`AppShell` is the one shell of every REIKA app: a g100 header with the app switcher, a side nav (tablet and up, rail or expanded, with a pinned collapse row), phone bottom tabs with More, and the content area. Breakpoints: phone below 42rem (header title, bottom tabs), tablet 42rem to 66rem (rail by default), desktop from 66rem (expanded by default).

```jsx
import { AppShell, PageHeader, MoreSection, MoreRow, AccountCard, SignOutRow, ThemeChoice } from '@reika-ds/react';

<AppShell
  appName="Example app"
  switcher={{ apps, currentId: 'one', signIn: { label: 'Sign in', href: '/sign-in' } }}
  nav={{
    groups: [{ id: 'work', label: 'Work', items: [{ id: 'tasks', label: 'Tasks', href: '/tasks', icon: Task, badge: 4 }] }],
    tabs: [{ id: 'tasks', label: 'Tasks', href: '/tasks', icon: Task }],
    more: { id: 'more', href: '/more', icon: Settings },
    moreActive: false,
  }}
  currentId="tasks"
  back={{ href: '/home', phoneOnly: true }}
  title="Tasks"
  sideNav={{ persistKey: 'example.nav' }}
  linkAs={RouterLink}
>
  <PageHeader title="Tasks" linkAs={RouterLink} />
</AppShell>;
```

- `linkAs` renders every link of the shell (see Router links above). The switcher modal opens external apps as plain anchors in a new tab.
- `back` replaces the switcher button on phone. `phoneOnly` hides it from tablet up (top-level pages).
- `title` shows the page title in the phone header bar. `PageHeader` inside the shell then hides its own title on phone (still read by screen readers); `hideTitleOnPhone` overrides it.
- `sideNav.persistKey` stores the rail or expanded choice in localStorage (guarded: a blocked store only loses the choice).
- `theme` sets the content colour theme (white, g10, g90, g100); the header is always g100.
- Other parts: `MoreSection`, `MoreRow`, `AccountCard`, `SignOutRow` (with `confirm`), `ThemeChoice`, `OfflineBanner` and `UpdateToast`. All are presentational: the app supplies the data, the routing, the storage and the sign-out.

### Plain HTML (no React)

For plain HTML/JS pages (for example the REIKA Bot dashboard, offline). Load the files in the order given in `packages/web/README.md` ("Plain HTML: load order"): `tokens.css`, `reika-ds.min.css` (the `@reika-ds/web` build, with Carbon's base), `web.css` (which includes the container rules) and `fonts/fonts.css`. `@reika-ds/styles/dist/reika-ds.css` has the tokens and reika styles but not Carbon's base, so use it only with Carbon's base loaded. Then put the markup below in the page. Classes are the ones `AppShell` renders; the md (42rem) switch between the side nav and the bottom tabs is CSS only, so the same markup works at every width. The root carries a Carbon theme class (`cds--white`, `cds--g10`, `cds--g90` or `cds--g100`) for the content area.

```html
<div class="rds-app-shell cds--white rds-app-shell--tabs">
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
```

The host script toggles the rail (the collapsed side nav) and keeps the stored choice. Nothing else is needed:

```js
const toggle = document.querySelector('.rds-app-shell__sidenav-toggle');
const side = document.querySelector('.rds-app-shell__sidenav');
const main = document.querySelector('.rds-app-shell__main');
const KEY = 'example.nav';

function setRail(rail) {
  side.classList.toggle('cds--side-nav--rail', rail);   // Carbon rail width
  main.classList.toggle('rds-app-shell__main--rail', rail); // content offset
  toggle.setAttribute('aria-expanded', String(!rail));
  toggle.setAttribute('aria-label', rail ? 'Expand navigation' : 'Collapse navigation');
  toggle.querySelector('.rds-app-shell__sidenav-toggle-text').hidden = rail;
  try { localStorage.setItem(KEY, rail ? 'rail' : 'expanded'); } catch (e) { /* storage blocked */ }
}

let stored = null;
try { stored = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
const wide = window.matchMedia('(min-width: 66rem)').matches;
setRail(stored ? stored === 'rail' : !wide);
toggle.addEventListener('click', () => setRail(toggle.getAttribute('aria-expanded') === 'true'));
```

Rules for the markup: `.rds-app-shell--tabs` adds the bottom padding for the phone tab bar (leave it off when there are no tabs). Mark exactly one nav link and one tab `aria-current="page"`. Phone shows the header title and the tab bar; from 42rem the side nav and the content offset apply.

## Migration 0.3 -> 0.4

0.4.0 is a minor release with breaking changes to `AppShell`.

| 0.3.4 | 0.4.0 |
| --- | --- |
| `nav={AppShellNavItem[]}` with `group: string` on each item | `nav={{ groups: NavGroup[], tabs, more, moreActive }}`; items sit in `groups[].items` |
| `more={{ label, href }}` (fifth phone tab) | `nav.more` (fifth tab); phone tabs are `nav.tabs` (at most four) |
| `current="id"` | `currentId="id"` (nav item id) |
| `switcher={{ apps, onSelect }}` with `apps[].current` (header menu) | `switcher={{ apps, currentId, signIn? }}`: a button opens a modal; `onSelect` is gone, rows navigate through `linkAs` |
| `labels.toggleNav` | `labels.collapse` and `labels.expand` (pinned footer row) |
| side nav content offset at lg only | offset from 42rem (rail or expanded) |
| no back control | `back`, `title`, `headerEnd`, `taskMode`, `sideNav`, `theme` and `linkAs` are new or kept |
| `PageHeader` title always visible | hidden visually on phone inside `AppShell` with `title`; `linkAs` for back and breadcrumb links |

Steps: rename `group` to `groups`, move `more` into `nav`, rename `current` to `currentId`, and replace the switcher `current` flags with `switcher.currentId`. Apps that pass no `switcher` keep the plain app name.

## Development

```sh
npm ci
npm test
npm run build
npm run dev -w apps/catalog
```

## Contributing

PRs need green CI before merge.

License: Apache-2.0. REIKA names and logos are trademarks and are not covered by the license.
