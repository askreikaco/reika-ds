import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { root } from './helpers';

// The three CSS entries in dist/. Apps that already load Carbon take components + utilities only.
const dist = (name: string): string => readFileSync(join(root, 'dist', name), 'utf8');
const components = dist('reika-ds.components.css');
const utilities = dist('reika-ds.utilities.css');
const bundle = dist('reika-ds.css');

// reika-ds.css size before the entry split (0.1.0 build), re-baselined for 0.4.0: the AppShell upgrade, the More list and the
// offline and update banners added about 11 KB of component CSS. Later growth needs a new baseline in the same PR.
// Re-baselined for 0.5.1: caution tone, HelperText, the phone Toolbar rows, StatGrid edges and the nav icon tokens (about 2.4 KB).
// Re-baselined for 1.0 shell batch (Button, toast, InlineNotification, Tabs, Stepper, Sheet contract) after merging main (#58): 191121 bytes.
// Re-baselined for 1.0 forms kit: 14 form components (PasswordInput, OtpInput, NumberInput, DateInput, checkbox, radio,
// SegmentedControl, Combobox, FileUpload, CopyField, FormSection, FormActions, FieldGrid, inline Field), about 31 KB.
// Re-baselined again for the plain-HTML forms CSS (toggle, search, segmented radios, details summary): about 6 KB more.
// Re-baselined for the 1.0 shell part 2 CSS (popover, menu, tooltip, public frame, status, record header, toolbar
// badge and chips, state kinds, switcher tile) on top of the shell part 1 and display kit baseline: about 15 KB more.
// Re-baselined after merging main with the 1.0 extras (pictogram, kanban, rating, redacted text, image viewer): about 11.8 KB on top of main.
// Re-baselined after merging main (#60 extras) with the shell part 2 CSS and the selected-segment and auth-width fixes: 217971 bytes.
// Re-baselined in 1.0.1 (was 217971): toggle pill and state text, tag touch targets, badge anchor, DataTable truncate,
// SegmentedControl wrap, dismissible tag close target. The guard still catches unplanned drift.
// Re-baselined in 1.0.3 (was 220607): file upload single mode, progress and status line; badge offset; form-actions sticky above the bottom nav; upload and badge fills on the primary button token.
// Re-baselined for the prototype PersonHeader, ListPage and DetailPage CSS (about 3.7 KB): 227279 bytes.
// Re-baselined for the HR promotion (Charts horizontal, diverging and comparison, StackedBarChart, MonthCountCalendar,
// InlineEditSection, CompletionRing and CompletionNudge, PresetChips, Toolbar download) on top of the PersonHeader baseline: 236142 bytes.
const BUNDLE_BYTES_BEFORE = 236142;

// Innermost rule blocks: [selector text, declarations]. @media wrappers are skipped, their rules are kept.
function rules(css: string): Array<{ selector: string; body: string }> {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
}

// Selectors of a stylesheet, one entry per comma-separated part. Keyframe steps are not selectors here.
function selectors(css: string): string[] {
  return rules(css)
    .filter((r) => !/^(from|to|\d+(\.\d+)?%)$/.test(r.selector))
    .flatMap((r) => r.selector.split(',').map((s) => s.trim()))
    .filter(Boolean);
}

describe('reika-ds.components.css', () => {
  it('has no theme: no :root, no data-theme, no prefers-color-scheme, no --cds-/--rk- definitions', () => {
    expect(components).not.toMatch(/:root/);
    expect(components).not.toMatch(/data-theme/);
    expect(components).not.toMatch(/prefers-color-scheme/);
    expect(components).not.toMatch(/--(cds|rk)-[\w-]+\s*:/);
  });

  it('every selector starts with .rds-', () => {
    const bad = selectors(components).filter((s) => !s.startsWith('.rds-'));
    expect(bad).toEqual([]);
  });

  it('defines no Carbon base selector (no .cds--* rule)', () => {
    // Compound selectors such as .rds-x.cds--y are component rules, so only a bare .cds-- start counts.
    // Only a selector that starts with .cds-- (after the start, a comma or a rule end) is a Carbon base rule; a descendant
    // override under an .rds- root (the toggle and segmented overrides) starts with .rds- and is a component rule.
    expect(components).not.toMatch(/(^|,\s*|}\s*)\.cds--/m);
    expect(selectors(components).filter((s) => s.startsWith('.cds--'))).toEqual([]);
  });

  it('has no rk- utilities', () => {
    expect(components).not.toMatch(/\.rk-[\w-]+/);
  });

  it('every selector also appears in the full bundle', () => {
    const inBundle = new Set(selectors(bundle));
    const missing = selectors(components).filter((s) => !inBundle.has(s));
    expect(missing).toEqual([]);
  });
});

describe('reika-ds.utilities.css', () => {
  it('every selector starts with .rk-', () => {
    const bad = selectors(utilities).filter((s) => !s.startsWith('.rk-'));
    expect(bad).toEqual([]);
  });

  it('has no Carbon base, theme or component rules', () => {
    expect(utilities).not.toMatch(/\.cds--/);
    expect(utilities).not.toMatch(/\.rds-/);
    expect(utilities).not.toMatch(/:root/);
    expect(utilities).not.toMatch(/--cds-[\w-]+\s*:/);
  });
});

describe('reika-ds.css (full bundle)', () => {
  it('stays within 1% of its size before the entry split', () => {
    const drift = Math.abs(bundle.length - BUNDLE_BYTES_BEFORE) / BUNDLE_BYTES_BEFORE;
    expect(drift, `bundle is ${bundle.length} bytes, expected about ${BUNDLE_BYTES_BEFORE}`).toBeLessThanOrEqual(0.01);
  });
});
