import { describe, expect, it } from 'vitest';
import { formatDay, formatDayShort, formatDayTime, formatMoney, formatMoneyShort, parseMoney, personName } from './format.js';

const now = new Date('2026-12-25T00:00:00Z');

describe('money', () => {
  it.each([
    [0, '0'],
    [-0.2, '0'],
    [10_500_000, '10,500,000'],
    [-250_000, '-250,000'],
  ])('full: %d', (value, text) => expect(formatMoney(value)).toBe(`${text}\u00a0₫`));

  it.each([
    [0, '0'],
    [-0.2, '0'],
    [5_000, '5,000'],
    [9_999, '9,999'],
    [10_000, '0.01M'],
    [50_000, '0.05M'],
    [500_000, '0.5M'],
    [950_000, '0.95M'],
    [999_999, '1M'],
    [1_250_000, '1.3M'],
    [161_900_000, '161.9M'],
    [872_800_000, '872.8M'],
    [999_949_999, '999.9M'],
    [999_960_000, '1B'],
    [1_200_000_000, '1.2B'],
    [44_500_000_000, '44.5B'],
    [1_200_000_000_000, '1,200B'],
    [-1_250_000, '-1.3M'],
    [-5_000, '-5,000'],
  ])('short: %d', (value, text) => expect(formatMoneyShort(value)).toBe(text));

  it('another currency keeps its code and its cents', () => {
    expect(formatMoney(1240.5, 'USD')).toBe('1,240.5\u00a0USD');
    expect(formatMoneyShort(1_240_000, 'USD')).toBe('1.2M\u00a0USD');
    expect(formatMoneyShort(12.5, 'USD')).toBe('12.5\u00a0USD');
  });

  it.each(['872,812,345', '872.812.345', '872812345', ' 872 812 345 ', '872.812.345 ₫', '872,812,345\u00a0₫'])('reads %s', (text) =>
    expect(parseMoney(text)).toEqual({ value: 872_812_345, valid: true }),
  );
  it.each([
    ['', null],
    ['0', 0],
    ['-0', 0],
    ['-1,500,000', -1_500_000],
    ['1.500', 1_500],
  ])('reads "%s" as %s', (text, value) => expect(parseMoney(text)).toEqual({ value, valid: true }));
  it.each(['1 5', '872 8', '1 50,000', '25 12 2026', '100000\t200000', '1500000\n2500000', '1.5', '1,5', '872.8', '1.500,00', '1,234.567', '1,23,456', '1,234,5678', '0.500', '1.', '.5', '5tr', '1.5M', '1e6', '₫', '--5', '99999999999999999999'])('refuses %s', (text) =>
    expect(parseMoney(text)).toEqual({ value: null, valid: false }),
  );

  it('reads back every amount it writes', () => {
    for (let value = 1; value < 2e13; value = Math.ceil(value * 1.13)) {
      expect(parseMoney(formatMoney(value)).value).toBe(value);
      expect(parseMoney(formatMoney(-value)).value).toBe(-value);
    }
  });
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
