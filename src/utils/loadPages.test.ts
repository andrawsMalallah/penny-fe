import assert from 'node:assert/strict';
import test from 'node:test';
import type { PaginatedResponse } from '../api/types';
import { loadAllPages, loadPages } from './loadPages';

/** A list of numbered rows, sent 10 at a time like the server does. */
function listOf(count: number) {
  const requested: number[] = [];
  const loadPage = async (page: number): Promise<PaginatedResponse<number>> => {
    requested.push(page);
    const rows = Array.from({ length: count }, (_, index) => index + 1);
    return {
      count,
      next: page * 10 < count ? `/?page=${page + 1}` : null,
      previous: page > 1 ? `/?page=${page - 1}` : null,
      results: rows.slice((page - 1) * 10, page * 10),
    };
  };
  return { requested, loadPage };
}

test('loads every row in order and asks for no page that does not exist', async () => {
  const list = listOf(23);
  assert.deepEqual(await loadAllPages(list.loadPage), Array.from({ length: 23 }, (_, index) => index + 1));
  assert.deepEqual(list.requested, [1, 2, 3]);
});

test('asks once when everything fits in the first page or there is nothing', async () => {
  for (const count of [0, 10]) {
    const list = listOf(count);
    assert.equal((await loadAllPages(list.loadPage)).length, count);
    assert.deepEqual(list.requested, [1]);
  }
});

test('stops at the number of pages asked for, or at the last one', async () => {
  assert.equal((await loadPages(listOf(45).loadPage, 2)).length, 2);
  // Rows deleted since then can leave fewer pages than were on screen.
  assert.equal((await loadPages(listOf(12).loadPage, 4)).length, 2);
});
