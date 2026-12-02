// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { kanban, pictogram, ratingBars, ratingInput, redactedText, scoreBadge, thumbGrid } from '../src/index.js';

const dom = (html) => {
  const root = document.createElement('div');
  root.innerHTML = html;
  return root;
};

describe('pictogram', () => {
  it('renders a 64 viewBox svg, decorative by default', () => {
    const el = dom(pictogram('passkey')).querySelector('svg');
    expect(el.getAttribute('viewBox')).toBe('0 0 64 64');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('.rds-pictogram__fg').length).toBeGreaterThan(1);
  });

  it('a label makes it a named image; each name has its own shapes; no fill attributes (colour from CSS)', () => {
    const names = ['passkey', 'authenticator', 'email-code'];
    const markup = names.map((n) => pictogram(n, { label: `Example ${n}` }));
    markup.forEach((m, i) => {
      const el = dom(m).querySelector('svg');
      expect(el.getAttribute('role')).toBe('img');
      expect(el.getAttribute('aria-label')).toBe(`Example ${names[i]}`);
      expect(m).not.toMatch(/ fill=| stroke=/);
    });
    expect(new Set(markup).size).toBe(3);
  });

  it('unknown name throws', () => {
    expect(() => pictogram('nope')).toThrow(/unknown pictogram/);
  });
});

describe('kanban', () => {
  const columns = [
    { id: 'todo', title: 'Example <b>to do</b>', cards: [{ id: 'c1', title: 'Example card', meta: 'Example meta' }] },
    { id: 'done', title: 'Example done', cards: [] },
  ];

  it('columns have a header with count and a cards list; text is escaped', () => {
    const root = dom(kanban({ label: 'Example board', columns }));
    expect(root.querySelector('[role="region"]').getAttribute('aria-label')).toBe('Example board');
    expect(root.querySelectorAll('section.rds-kanban__col')).toHaveLength(2);
    expect(root.querySelector('.rds-kanban__title').innerHTML).toContain('&lt;b&gt;');
    expect(root.querySelector('.rds-kanban__count').textContent).toContain('1');
    expect(root.querySelector('.rds-kanban__empty').textContent).toBe('No cards');
  });

  it('move menu is a details list of links to the other columns (works without JS)', () => {
    const root = dom(kanban({ columns, moveHref: (c, from, to) => `/move?card=${c.id}&from=${from}&to=${to}` }));
    const links = [...root.querySelectorAll('.rds-kanban__move-list a')];
    expect(links.map((a) => a.textContent)).toEqual(['Example done']);
    expect(links[0].getAttribute('href')).toBe('/move?card=c1&from=todo&to=done');
    expect(root.querySelector('details.rds-kanban__move > summary').textContent).toBe('Move to…');
  });

  it('unsafe move links are neutralised', () => {
    const root = dom(kanban({ columns, moveHref: () => 'javascript:alert(1)' }));
    expect(root.querySelector('.rds-kanban__move-item').getAttribute('href')).toBe('#');
  });
});

describe('rating', () => {
  const criteria = [{ id: 'a', label: 'Example A', value: 4 }, { id: 'b', label: 'Example B' }];

  it('ratingBars: one row per criterion, fill class from value, value text', () => {
    const root = dom(ratingBars({ criteria, label: 'Example ratings' }));
    expect(root.querySelectorAll('li.rds-rating-bars__row')).toHaveLength(2);
    expect(root.querySelector('.rds-rating-bars__fill--4')).not.toBeNull();
    expect(root.querySelector('.rds-rating-bars__fill--0')).not.toBeNull();
    expect(root.querySelector('.rds-rating-bars__value').textContent).toBe('4.0 / 5');
    const half = dom(ratingBars({ criteria: [{ id: 'h', label: 'Half', value: 4.5 }] }));
    expect(half.querySelector('.rds-rating-bars__value').textContent).toBe('4.5 / 5');
  });

  it('scoreBadge: one decimal and an accessible name', () => {
    const root = dom(scoreBadge({ score: 4.04, label: 'Overall' }));
    expect(root.querySelector('[role="img"]').getAttribute('aria-label')).toBe('4.0 of 5, Overall');
    expect(root.querySelector('.rds-score__value').textContent).toBe('4.0');
  });

  it('ratingInput: a radiogroup per criterion, five native radios, the saved value checked', () => {
    const root = dom(ratingInput({ name: 'rate', criteria, value: { a: 4 } }));
    const groups = root.querySelectorAll('[role="radiogroup"]');
    expect(groups).toHaveLength(2);
    expect(groups[0].querySelectorAll('input[type="radio"]')).toHaveLength(5);
    expect(groups[0].querySelector('input:checked').value).toBe('4');
    expect(groups[1].querySelector('input:checked')).toBeNull();
    expect(groups[0].querySelector('input').name).toBe('rate-a');
  });
});

describe('redactedText and thumbGrid', () => {
  it('redactedText: default and block variant, long Vietnamese label', () => {
    const root = dom(redactedText({ block: true, label: 'Đã ẩn vì quyền riêng tư', placeholder: 'Đã ẩn' }));
    const el = root.querySelector('[role="img"]');
    expect(el.getAttribute('aria-label')).toBe('Đã ẩn vì quyền riêng tư');
    expect(el.textContent).toBe('Đã ẩn');
    expect(el.classList.contains('rds-redacted--block')).toBe(true);
    expect(dom(redactedText()).querySelector('[aria-label="Hidden for privacy"]')).not.toBeNull();
  });

  it('thumbGrid links each thumbnail to its full image', () => {
    const root = dom(thumbGrid({ label: 'Example gallery', images: [{ src: 'example.jpg', alt: 'Example one' }] }));
    const a = root.querySelector('a.rds-thumb-grid__btn');
    expect(a.getAttribute('href')).toBe('example.jpg');
    expect(a.getAttribute('aria-label')).toBe('Example one');
    expect(root.querySelector('img').getAttribute('loading')).toBe('lazy');
  });
});
