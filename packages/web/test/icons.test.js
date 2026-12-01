// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { icon, iconNames } from '../src/index.js';

// Carbon 32px paths, copied from @carbon/icons-react 11.92.0 (Apache-2.0). The fixture is the source of truth:
// a web icon must equal its Carbon shape, so nothing is hand-drawn.
const here = dirname(fileURLToPath(import.meta.url));
const carbon = JSON.parse(readFileSync(join(here, 'fixtures', 'carbon-icons-32.json'), 'utf8'));

const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

describe('icons are Carbon shapes', () => {
  it('the icon set is exactly the Carbon fixture (no extra or missing names)', () => {
    expect([...iconNames].sort()).toEqual(Object.keys(carbon).sort());
  });

  it('the set has 79 Carbon icons (32 before 1.0, 8 shell 1.0 icons, 39 more reika-app icons for 1.0 extras)', () => {
    expect(Object.keys(carbon)).toHaveLength(79);
    expect(iconNames).toHaveLength(79);
  });

  it('every reika-app icon name is present', () => {
    const required = ['chevron-right', 'chevron-left', 'chevron-down', 'add', 'information', 'close', 'trash-can', 'launch',
      'chart-column', 'download', 'edit', 'logout', 'checkmark', 'checkmark-filled', 'checkmark-outline', 'time', 'user',
      'user-multiple', 'calendar', 'shopping-bag', 'renew', 'locked', 'error-filled', 'warning-filled', 'warning-alt-filled',
      'settings', 'idea', 'document', 'map', 'plug', 'building', 'share', 'overflow-menu-vertical', 'overflow-menu-horizontal',
      'menu', 'search', 'enterprise', 'location', 'calculator', 'star', 'notification', 'wallet', 'view', 'view-off', 'activity',
      'bot', 'cloud', 'home', 'list', 'money', 'policy', 'chart-line-data', 'data-backup', 'password', 'rocket', 'in-progress',
      'mobile-download', 'send', 'link', 'laptop', 'login', 'switcher', 'fingerprint-recognition', 'arrows-vertical', 'filter',
      'email', 'flash', 'portfolio', 'upload', 'copy', 'cloud-offline', 'arrow-left'];
    for (const name of required) expect(iconNames).toContain(name);
  });

  it('every name renders an svg with viewBox 0 0 32 32', () => {
    for (const name of iconNames) {
      const el = new DOMParser().parseFromString(icon(name), 'image/svg+xml').documentElement;
      expect(el.tagName.toLowerCase(), name).toBe('svg');
      expect(el.getAttribute('viewBox'), name).toBe('0 0 32 32');
    }
  });

  for (const name of Object.keys(carbon)) {
    it(`${name} equals the Carbon 32px shape`, () => {
      expect(inner(icon(name))).toBe(carbon[name]);
    });
  }
});
