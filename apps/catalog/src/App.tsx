import { useEffect, useState } from 'react';
import { ContentSwitcher, Switch, Theme } from '@carbon/react';
import { routeFor, routes } from './routes';
import { ShellDemo } from './pages/AppShellPage';

// ?frame=1 renders only the page (or the shell demo for demo=shell, or the page inside the shell for demo=page), for iframes in the catalog.
function framedParams(): { framed: boolean; demo: string | null } {
  const params = new URLSearchParams(window.location.search);
  return { framed: params.get('frame') === '1', demo: params.get('demo') };
}

// g10 = light, g100 = dark. The initial theme can come from ?theme=g100 (used for screenshots).
type CatalogTheme = 'g10' | 'g100';
const THEMES: CatalogTheme[] = ['g10', 'g100'];

function initialTheme(): CatalogTheme {
  return new URLSearchParams(window.location.search).get('theme') === 'g100' ? 'g100' : 'g10';
}

function useHash(): string {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

export function App() {
  const [theme, setTheme] = useState<CatalogTheme>(initialTheme);
  // Carbon's theme class on body too, so the page background and text follow the theme outside the Theme wrapper.
  useEffect(() => {
    const cls = `cds--${theme}`;
    document.body.classList.add(cls);
    return () => document.body.classList.remove(cls);
  }, [theme]);
  const current = routeFor(useHash());
  const { Page } = current;
  const { framed, demo } = framedParams();

  if (framed) {
    return <Theme theme={theme}><main className="catalog__framed">{demo === 'shell' ? <ShellDemo /> : demo === 'page' ? <ShellDemo><Page /></ShellDemo> : <Page />}</main></Theme>;
  }

  return (
    <Theme theme={theme}>
      <div className="catalog">
        <header className="catalog__header">
          <p className="catalog__title">REIKA DS catalog</p>
          <ContentSwitcher
            size="sm"
            selectedIndex={THEMES.indexOf(theme)}
            onChange={({ index }) => setTheme(THEMES[index ?? 0])}
            aria-label="Theme"
          >
            <Switch name="g10" text="Light (g10)" />
            <Switch name="g100" text="Dark (g100)" />
          </ContentSwitcher>
        </header>
        <nav className="catalog__nav" aria-label="Components">
          {routes.map((route) => (
            <a
              key={route.slug}
              href={`#/${route.slug}`}
              className="catalog__link"
              aria-current={route.slug === current.slug ? 'page' : undefined}
            >
              {route.title}
            </a>
          ))}
        </nav>
        <main className="catalog__main">
          <Page />
        </main>
      </div>
    </Theme>
  );
}
