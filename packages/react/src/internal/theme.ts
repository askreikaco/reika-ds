export type ThemeMode = 'system' | 'light' | 'dark';

// Applies a theme mode the way web themeController does: light and dark set data-theme on <html> and the matching
// Carbon theme class (g10, g100); system removes both and the tokens follow prefers-color-scheme.
export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode);
  else root.removeAttribute('data-theme');
  root.classList.toggle('cds--g10', mode === 'light');
  root.classList.toggle('cds--g100', mode === 'dark');
}
