import { describe, expect, it } from 'vitest';
import { formatDay, formatDayShort, formatDayTime, formatMoney, formatMoneyShort, personName } from './format.js';

const now = new Date('2026-12-25T00:00:00Z');

describe('money', () => {
  it.each([
    [0, '0\u00a0₫'],
    [10_500_000, '10.500.000\u00a0₫'],
    [-250_000, '-250.000\u00a0₫'],
  ])('full: %d', (value, text) => expect(formatMoney(value)).toBe(text));

  it.each([
    [999_999, '999.999\u00a0₫'],
    [10_500_000, '10,5M\u00a0₫'],
    [-120_000_000, '-120M\u00a0₫'],
    [1_200_000_000, '1.200M\u00a0₫'],
  ])('short: %d', (value, text) => expect(formatMoneyShort(value)).toBe(text));
});

describe('days', () => {
  it('a calendar day stays that day', () => expect(formatDay('2026-01-02')).toBe('2 Jan 2026'));
  it('a moment late in the UTC day is the next day in Vietnam', () => {
    expect(formatDay('2026-12-24T18:00:00Z')).toBe('25 Dec 2026');
    expect(formatDayTime('2026-12-24T18:05:00Z')).toBe('25 Dec 2026 01:05');
  });
  it('short: the year only when it is another year', () => {
    expect(formatDayShort('2026-03-01', now)).toBe('Sun 1 Mar');
    expect(formatDayShort('2025-03-01', now)).toBe('1 Mar 2025');
  });
  it('short: the year changes at midnight in Vietnam', () => {
    expect(formatDayShort('2027-01-01', new Date('2026-12-31T17:00:00Z'))).toBe('Fri 1 Jan');
  });
});

describe('a day that is empty or broken', () => {
  it.each([null, undefined, '', 'not a day', '2026-13-45', new Date('x')])('%s is a dash', (value) => {
    expect([formatDay(value), formatDayShort(value, now), formatDayTime(value)]).toEqual(['—', '—', '—']);
  });
});

describe('personName', () => {
  it.each([
    ['lan.tran@example.com', 'Lan Tran'],
    ['lan@example.com', 'Lan'],
    ['Lan Tran', 'Lan Tran'],
  ])('%s', (person, name) => expect(personName(person)).toBe(name));
});
