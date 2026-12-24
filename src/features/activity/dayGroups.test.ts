import assert from 'node:assert/strict';
import test from 'node:test';
import type { DayTotals, Transaction } from '../../api/types';
import { groupByDay } from './dayGroups';

const entry = (id: number, date: string) => ({ id, date }) as Transaction;
const totals = (date: string, expense: string): DayTotals => ({
  date,
  IQD: { income: '0.00', expense },
  USD: { income: '0.00', expense: '0.00' },
});

test('groups entries by day in their order and adds the totals of each day', () => {
  const groups = groupByDay(
    [entry(3, '2026-12-24'), entry(2, '2026-12-24'), entry(1, '2026-12-23')],
    [totals('2026-12-24', '42500.00')]
  );
  assert.deepEqual(groups.map((day) => [day.date, day.entries.map(({ id }) => id)]), [
    ['2026-12-24', [3, 2]],
    ['2026-12-23', [1]],
  ]);
  assert.equal(groups[0].totals?.IQD.expense, '42500.00');
  // A day with only transfers or debt money has no income or spending to show.
  assert.equal(groups[1].totals, null);
});

test('has no groups without entries', () => {
  assert.deepEqual(groupByDay([], []), []);
});
