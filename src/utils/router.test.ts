import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseHashRoute,
  buildHashRoute,
  DEFAULT_ACTIVITY_FILTERS,
} from './router';

test('parseHashRoute parses activity filters and ignores the page of old links', () => {
  const parsed = parseHashRoute(
    '#activity?account=4&kind=expense&currency=IQD&start=2026-01-01&end=2026-01-31&page=3'
  );
  assert.equal(parsed.name, 'activity');
  assert.deepEqual(parsed.activity, {
    account: '4',
    category: '',
    kind: 'expense',
    currency: 'IQD',
    start: '2026-01-01',
    end: '2026-01-31',
  });
});

test('activity drops legacy name searches and keeps ID links', () => {
  const oldLink = parseHashRoute('#activity?account_search=Cash&category_search=Food&account=4');
  assert.equal(oldLink.activity.account, '4');
  assert.equal(buildHashRoute(oldLink), '#activity?account=4');
  assert.equal(parseHashRoute('#activity?account=4').activity.account, '4');
});

test('parseHashRoute parses debt detail ID and budget month', () => {
  const debt = parseHashRoute('#debts/42');
  assert.equal(debt.name, 'debt-detail');
  assert.equal(debt.debtId, 42);

  const budget = parseHashRoute('#budgets?month=2026-11');
  assert.equal(budget.name, 'budgets');
  assert.equal(budget.month, '2026-11');
});

test('buildHashRoute round-trips cleanly', () => {
  const hash = buildHashRoute({
    name: 'activity',
    activity: {
      ...DEFAULT_ACTIVITY_FILTERS,
      currency: 'USD',
      kind: 'transfer',
    },
  });
  assert.equal(hash, '#activity?kind=transfer&currency=USD');
  assert.deepEqual(parseHashRoute(hash).activity, {
    ...DEFAULT_ACTIVITY_FILTERS,
    currency: 'USD',
    kind: 'transfer',
  });
});

test('settings pages have their own address and unknown ones show the list', () => {
  const about = parseHashRoute('#settings/about');
  assert.equal(about.name, 'settings');
  assert.equal(about.settingsSection, 'about');
  assert.equal(buildHashRoute(about), '#settings/about');
  assert.equal(parseHashRoute('#settings').settingsSection, undefined);
  assert.equal(parseHashRoute('#settings/unknown').settingsSection, undefined);
  assert.equal(parseHashRoute('#settings/unknown').name, 'settings');
});

test('More, Categories and Groups are pages of their own', () => {
  assert.equal(parseHashRoute('#more').name, 'more');
  assert.equal(parseHashRoute('#categories').name, 'categories');
  assert.equal(parseHashRoute('#groups').name, 'groups');
});

test('Accounts can show one group, and ignores a group that is not a number', () => {
  const oneGroup = parseHashRoute('#accounts?group=7');
  assert.equal(oneGroup.name, 'accounts');
  assert.equal(oneGroup.groupId, 7);
  assert.equal(buildHashRoute(oneGroup), '#accounts?group=7');
  assert.equal(parseHashRoute('#accounts').groupId, undefined);
  assert.equal(parseHashRoute('#accounts?group=x').groupId, undefined);
  assert.equal(buildHashRoute({ name: 'accounts' }), '#accounts');
});

test('Recurring can open on the plans of one account or category', () => {
  const ofAccount = parseHashRoute('#recurring?account=3');
  assert.equal(ofAccount.accountId, 3);
  assert.equal(buildHashRoute(ofAccount), '#recurring?account=3');
  const ofCategory = parseHashRoute('#recurring?category=5');
  assert.equal(ofCategory.categoryId, 5);
  assert.equal(buildHashRoute(ofCategory), '#recurring?category=5');
  assert.equal(parseHashRoute('#recurring?account=x').accountId, undefined);
  assert.equal(buildHashRoute({ name: 'recurring' }), '#recurring');
});
