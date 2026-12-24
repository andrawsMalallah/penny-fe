import assert from 'node:assert/strict';
import test from 'node:test';
import type { DayTotals, Transaction, TransactionPage } from '../../api/types';
import { groupByDay } from './dayGroups';
import { joinEntryPages } from './entryPages';

const page = (ids: number[], date: string, next: string | null): TransactionPage => ({
  count: 5,
  next,
  previous: null,
  results: ids.map((id) => ({ id, date }) as Transaction),
  day_totals: [{ date } as DayTotals],
});

test('joins pages into one list and shows a day that spans two pages once', () => {
  const joined = joinEntryPages([
    page([5, 4, 3], '2026-12-24', '/?page=2'), page([2, 1], '2026-12-24', null),
  ]);
  assert.equal(joined.count, 5);
  assert.equal(joined.hasMore, false);
  const days = groupByDay(joined.entries, joined.dayTotals);
  assert.deepEqual(days.map((day) => day.entries.map(({ id }) => id)), [[5, 4, 3, 2, 1]]);
});

test('shows an entry once when a new one pushed it onto the next page', () => {
  const joined = joinEntryPages([
    page([5, 4, 3], '2026-12-24', '/?page=2'), page([3, 2], '2026-12-24', '/?page=3'),
  ]);
  assert.deepEqual(joined.entries.map(({ id }) => id), [5, 4, 3, 2]);
  assert.equal(joined.hasMore, true);
});
