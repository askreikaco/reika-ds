import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cssBlock, dist, distTokens, root } from './helpers';

const fixture = JSON.parse(readFileSync(join(root, 'test', 'fixtures', 'app-values.json'), 'utf8')) as {
  reika: Record<string, unknown>;
  chart: { light: string[]; dark: string[] };
  palette: Record<string, { light: string; dark: string }>;
};

describe('parity: dist equals the reika-app values in the fixture', () => {
  const d = distTokens();

  it('every fixture reika value equals dist (including density options)', () => {
    for (const [key, value] of Object.entries(fixture.reika)) {
      // z-layers: every app layer keeps its value; REIKA may add layers between them (sticky, pop, modal).
      if (key === 'z-layers') expect(d.reika[key], `reika.${key}`).toMatchObject(value as object);
      else expect(d.reika[key], `reika.${key}`).toEqual(value);
    }
  });

  it('added z-layers keep the app order: raised < sticky < bar < shell < pop < modal < toast', () => {
    const z = d.reika['z-layers'] as Record<string, number>;
    const order = ['raised', 'sticky', 'bar', 'shell', 'pop', 'modal', 'toast'];
    expect(Object.keys(z).sort()).toEqual([...order].sort());
    for (let i = 1; i < order.length; i++) expect(z[order[i]], order[i]).toBeGreaterThan(z[order[i - 1]]);
  });

  it('chart palette equals dist (light and dark)', () => {
    expect(d.chart).toEqual(fixture.chart);
  });

  it('REIKA palette (carbon-palette refs) equals the app values', () => {
    for (const [name, pair] of Object.entries(fixture.palette)) {
      expect(d.palette.light[name], `palette.light.${name}`).toBe(pair.light);
      expect(d.palette.dark[name], `palette.dark.${name}`).toBe(pair.dark);
    }
  });

  it('brand colours equal the src values and are emitted in every output (json, css, scss, ts)', () => {
    const brand: Record<string, string> = {
      teal: '#0097A7',
      green: '#18453F',
      mint: '#00F7B8',
      dark: '#000000',
      white: '#FFFFFF',
      'green-hover': '#163E39',
      'green-active': '#133732',
    };
    expect(d.brand).toEqual(brand);
    const css = dist('tokens.css');
    const root = cssBlock(css, ':root {');
    for (const [name, hex] of Object.entries(brand)) {
      expect(root[`rk-brand-${name}`], `tokens.css :root --rk-brand-${name}`).toBe(hex);
      expect(dist('_tokens.scss')).toContain(`$rk-brand-${name}: var(--rk-brand-${name});`);
      expect(dist('tokens.ts')).toMatch(new RegExp(`"${name}": "${hex}"`));
    }
    // Brand is not theme-specific: declared once in :root, never repeated in the dark blocks.
    expect(cssBlock(css, '[data-theme="dark"] {')['rk-brand-teal']).toBeUndefined();
  });

  it('tag-background-green resolves to #a7f0ba (light) and #044317 (dark)', () => {
    expect(d.palette.light['tag-background-green']).toBe('#a7f0ba');
    expect(d.palette.dark['tag-background-green']).toBe('#044317');
    const css = dist('tokens.css');
    expect(cssBlock(css, ':root {')['rk-tag-background-green']).toBe('#a7f0ba');
    expect(cssBlock(css, '[data-theme="dark"] {')['rk-tag-background-green']).toBe('#044317');
  });

  it('every dist reika key not in the fixture names its source in _sources (an app, or generic for Carbon-derived values)', () => {
    const unchecked = Object.keys(d.reika).filter((k) => !(k in fixture.reika));
    expect(unchecked.sort()).toEqual(Object.keys(d.sources).sort());
    for (const key of unchecked) expect(d.sources[key], `sources.${key}`).toMatch(/^(workforce|giapha|generic) /);
  });
});
