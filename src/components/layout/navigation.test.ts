import test from 'node:test';
import assert from 'node:assert/strict';
import { MOBILE_PRIMARY_TABS, MORE_PAGES, SIDE_MENU_GROUPS, isRouteActive } from './navigation';

test('debt detail remains on the Debts mobile tab', () => {
  assert.equal(isRouteActive('debt-detail', 'debts'), true);
  assert.equal(MOBILE_PRIMARY_TABS.length, 4);
});

test('More is marked for every page it opens and for no other', () => {
  for (const page of MORE_PAGES) assert.equal(isRouteActive(page, 'more'), true);
  assert.equal(isRouteActive('monthly', 'more'), true);
  for (const page of ['overview', 'activity', 'debts', 'debt-detail'] as const) {
    assert.equal(isRouteActive(page, 'more'), false);
  }
});

test('phones and computers reach the same pages', () => {
  const onPhones = [...MOBILE_PRIMARY_TABS, ...MORE_PAGES].filter((page) => page !== 'more');
  assert.deepEqual([...onPhones].sort(), [...SIDE_MENU_GROUPS.flat()].sort());
});
