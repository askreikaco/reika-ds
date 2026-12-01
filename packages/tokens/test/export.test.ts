import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cssBlock, dist, distExport, root } from './helpers';

const css = dist('tokens.css');
const light = cssBlock(css, ':root {');
const dark = cssBlock(css, '[data-theme="dark"] {');
const rkNames = (block: Record<string, string>) => Object.keys(block).filter((k) => k.startsWith('rk-'));
const isLiteral = (v: unknown): boolean => typeof v === 'string' && !v.includes('var(') && !v.includes('color-mix');
const leaves = (v: unknown, out: unknown[] = []): unknown[] => {
  if (v !== null && typeof v === 'object') for (const x of Object.values(v)) leaves(x, out);
  else out.push(v);
  return out;
};
const contrast = (a: string, b: string): number => {
  const lum = (h: string) => {
    const c = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('tokens.json: email-safe literal export', () => {
  const e = distExport();

  it('has light, dark and email; no var( and no color-mix anywhere', () => {
    expect(Object.keys(e).sort()).toEqual(['dark', 'email', 'light']);
    expect(dist('tokens.literal.json')).not.toMatch(/var\(|color-mix/);
  });

  it('every value is a literal (string without var() or color-mix)', () => {
    for (const v of leaves(e)) expect(isLiteral(v), String(v)).toBe(true);
  });

  it('light and dark carry the same keys, and every --rk-* of tokens.css :root is in light', () => {
    expect(Object.keys(e.dark).sort()).toEqual(Object.keys(e.light).sort());
    expect(Object.keys(e.light).filter((k) => k.startsWith('rk-')).sort()).toEqual(rkNames(light).sort());
  });

  it('SSO tokens exist in both themes, as resolved literals', () => {
    for (const k of ['rk-brand-green', 'rk-brand-green-hover', 'rk-brand-green-active', 'cds-background', 'cds-layer-01', 'cds-layer-02',
      'cds-border-subtle-01', 'cds-border-strong-01', 'cds-text-primary', 'cds-text-secondary', 'cds-text-placeholder', 'cds-text-on-color',
      'cds-support-error', 'cds-support-warning', 'cds-support-success', 'cds-support-info', 'cds-focus', 'cds-link-primary']) {
      expect(e.light[k], `light ${k}`).toMatch(/^(#|rgba\()/);
      expect(e.dark[k], `dark ${k}`).toMatch(/^(#|rgba\()/);
    }
    expect(e.light['rk-control-h']).toBe('48px');
    expect(e.light['rk-focus-ring-w']).toBe('2px');
    expect(e.dark['rk-focus-ring-w']).toBe('2px');
  });

  it('field-01/02 and the shadow tokens are exported as literals in both themes', () => {
    expect(e.light['cds-field-01']).toBe('#ffffff');
    expect(e.light['cds-field-02']).toBe('#f4f4f4');
    expect(e.dark['cds-field-01']).toBe('#262626');
    expect(e.dark['cds-field-02']).toBe('#393939');
    for (const k of ['rk-shadow', 'rk-shadow-pop']) {
      expect(e.light[k], `light ${k}`).toBeDefined();
      expect(e.dark[k], `dark ${k}`).toBeDefined();
    }
    expect(e.light['rk-shadow']).toBe('none');
    expect(e.light['rk-shadow-pop']).toBe('0 0.125rem 0.375rem rgba(0, 0, 0, 0.3)');
  });

  it('chart categorical tokens: cat-N equal chart-N in each theme', () => {
    expect(e.light['rk-cat-1']).toBe(e.light['rk-chart-1']);
    expect(e.dark['rk-cat-1']).toBe(e.dark['rk-chart-1']);
    expect(e.dark['rk-cat-5']).toBe(e.dark['rk-chart-5']);
    expect(e.dark['rk-cat-1']).not.toBe(e.light['rk-cat-1']);
  });

  it('email section: status tints are hex and light; button specs use the brand green with AA contrast', () => {
    const tint = e.email['status-tint'] as Record<string, string>;
    for (const v of Object.values(tint)) expect(v).toMatch(/^#[0-9A-F]{6}$/i);
    const btn = e.email.button as Record<string, Record<string, string>>;
    for (const name of ['primary', 'secondary', 'danger']) {
      expect(Object.keys(btn[name]).sort()).toEqual(['background', 'border', 'color', 'padding', 'radius']);
      expect(btn[name].padding).toBe('12px 24px');
      expect(btn[name].radius).toBe('0');
    }
    expect(btn.primary.background).toBe(e.light['rk-brand-green']);
    expect(contrast(btn.primary.color, btn.primary.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(btn.danger.color, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('tokens.css: REIKA names', () => {
  it('font, width, icon, fs, radius, control and nav tokens are declared in :root', () => {
    for (const k of ['rk-font', 'rk-font-sans', 'rk-font-serif', 'rk-font-mono', 'rk-font-email', 'rk-icon-lg', 'rk-w-xs', 'rk-w-sm', 'rk-w-md',
      'rk-w-lg', 'rk-email-w', 'rk-fs-10', 'rk-fs-11', 'rk-fs-24', 'rk-fs-heading-page', 'rk-radius', 'rk-radius-pill', 'rk-control-h', 'rk-focus-ring-w', 'rk-nav-h']) {
      expect(light[k], k).toBeDefined();
    }
    expect(light['rk-font']).toBe('var(--rk-font-sans)');
    expect(light['rk-radius']).toBe('0');
    expect(light['rk-radius-pill']).toBe('999px');
  });

  it('breakpoints are px in :root and in the Sass partial, with 767px legacy', () => {
    expect(light['rk-bp-sm']).toBe('320px');
    expect(light['rk-bp-md']).toBe('672px');
    expect(light['rk-bp-lg']).toBe('1056px');
    expect(light['rk-bp-xlg']).toBe('1312px');
    expect(light['rk-bp-max']).toBe('1584px');
    expect(light['rk-bp-legacy']).toBe('767px');
    const scss = dist('_breakpoints.scss');
    expect(scss).toContain('$rk-bp-md: 672px;');
    expect(scss).toContain('$rk-bp-legacy: 767px;');
  });

  it('the Frappe bridge only references variables that tokens.css declares in :root and in dark', () => {
    const bridge = dist('frappe-bridge.css');
    const refs = [...bridge.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(10);
    for (const r of refs) {
      expect(light[r] !== undefined || dark[r] !== undefined, r).toBe(true);
    }
    expect(bridge).toMatch(/:root \{/);
  });
});

describe('dist ships every file the package consumers need', () => {
  it('frappe-bridge.css and _breakpoints.scss are in dist', () => {
    expect(readFileSync(join(root, 'dist', 'frappe-bridge.css'), 'utf8')).toContain('--text-color');
    expect(readFileSync(join(root, 'dist', '_breakpoints.scss'), 'utf8')).toContain('$rk-bp-sm');
  });
});
