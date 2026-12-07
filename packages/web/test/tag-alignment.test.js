// Tag alignment (1.0.2): a base tag rule must not set align-self, or it beats a container that centres its children
// (the shell header-end). Width is fit-content instead, so a tag does not stretch in a column flex parent.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');
const ruleBody = (css, selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`(^|\\n)\\s*${esc}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : null;
};

describe('tag alignment (web.css)', () => {
  const css = read('../src/web.css');

  it('.rds-tag has no align-self', () => {
    const body = ruleBody(css, '.rds-tag');
    expect(body).not.toBeNull();
    expect(body).not.toMatch(/align-self/);
  });

  it('.rds-tag is fit-content wide, capped at its container, so a column parent does not stretch it', () => {
    const body = ruleBody(css, '.rds-tag');
    expect(body).toMatch(/inline-size:\s*fit-content/);
    expect(body).toMatch(/max-inline-size:\s*100%/);
  });
});

describe('tag and badge base rules in @reika-ds/styles', () => {
  it('.rds-status-tag and .rds-badge-anchor have no align-self and are fit-content wide', () => {
    const status = read('../../styles/src/components/_status-tag.scss');
    const badge = read('../../styles/src/components/_badge.scss');
    const statusBody = ruleBody(status, '.rds-status-tag');
    const anchorBody = ruleBody(badge, '.rds-badge-anchor');
    expect(statusBody).not.toMatch(/align-self/);
    expect(statusBody).toMatch(/inline-size:\s*fit-content/);
    expect(anchorBody).not.toMatch(/align-self/);
    expect(anchorBody).toMatch(/inline-size:\s*fit-content/);
  });
});
