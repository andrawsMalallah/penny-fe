import assert from 'node:assert/strict';
import test from 'node:test';
import type { BudgetRow } from '../api/types';
import {
  budgetsNeedingAttention,
  changedOpening,
  changesFromDeleting,
  isLockedRecord,
} from './moneyRecords';

const entry = {
  account: 1,
  account_name: 'Wallet',
  destination: null,
  destination_name: null,
  currency: 'IQD' as const,
  amount: '100.25',
  received_amount: null,
};
const wallet = { accountId: 1, accountName: 'Wallet', currency: 'IQD' };

test('deleting income or debt money received takes it back out', () => {
  for (const kind of ['income', 'debt_in'] as const) {
    assert.deepEqual(changesFromDeleting({ ...entry, kind }), [{ ...wallet, amount: '-100.25' }]);
  }
});

test('deleting an expense or debt money paid returns it', () => {
  for (const kind of ['expense', 'debt_out'] as const) {
    assert.deepEqual(changesFromDeleting({ ...entry, kind }), [{ ...wallet, amount: '100.25' }]);
  }
});

test('deleting a transfer moves the money back between both accounts', () => {
  assert.deepEqual(
    changesFromDeleting({ ...entry, kind: 'transfer', destination: 2, destination_name: 'Bank' }),
    [
      { ...wallet, amount: '100.25' },
      { accountId: 2, accountName: 'Bank', currency: 'IQD', amount: '-100.25' },
    ]
  );
});

test('deleting an exchange reverses both currencies of one account', () => {
  assert.deepEqual(changesFromDeleting({ ...entry, kind: 'exchange', received_amount: '0.07' }), [
    { ...wallet, amount: '100.25' },
    { ...wallet, currency: 'USD', amount: '-0.07' },
  ]);
});

test('a record is locked when either of its accounts is archived', () => {
  assert.equal(isLockedRecord({}), false);
  assert.equal(isLockedRecord({ account_archived: false, destination_archived: false }), false);
  assert.equal(isLockedRecord({ account_archived: true }), true);
  assert.equal(isLockedRecord({ account_archived: false, destination_archived: true }), true);
});

test('only corrected opening values are sent, and mistakes are never dropped silently', () => {
  const opening = { iqd: '50.00', usd: '0.00', effective_date: '2026-01-05' };
  assert.deepEqual(changedOpening(opening, { iqd: '50.00', usd: ' 0.00 ', date: '2026-01-05' }), {});
  assert.deepEqual(changedOpening(opening, { iqd: '50', usd: '0', date: '2026-01-05' }), {});
  assert.deepEqual(changedOpening(opening, { iqd: '60', usd: '0.00', date: '2026-01-01' }), {
    opening_iqd: '60',
    opening_date: '2026-01-01',
  });
  assert.deepEqual(changedOpening(opening, { iqd: 'abc', usd: '', date: '2026-01-05' }), {
    opening_iqd: 'abc',
  });
  assert.deepEqual(changedOpening(opening, { iqd: '', usd: '', date: '2026-01-05' }), {
    opening_iqd: '0.00',
  });
});

test('budgets needing attention are the over-limit ones, then the closest to their limit', () => {
  const budget = (id: number, iqd: [string, string | null], usd: [string, string | null]) =>
    ({
      category_id: id,
      IQD: { spent: iqd[0], limit: iqd[1], over: Number(iqd[0]) > Number(iqd[1] ?? Infinity) },
      USD: { spent: usd[0], limit: usd[1], over: Number(usd[0]) > Number(usd[1] ?? Infinity) },
    }) as BudgetRow;
  const watched = budgetsNeedingAttention([
    budget(1, ['79.00', '100.00'], ['0.00', null]),
    budget(2, ['80.00', '100.00'], ['0.00', null]),
    budget(3, ['0.00', null], ['95.00', '100.00']),
    budget(4, ['10.00', '100.00'], ['100.01', '100.00']),
    budget(5, ['300.00', '100.00'], ['0.00', null]),
    budget(6, ['500.00', null], ['0.00', null]),
  ]);
  assert.deepEqual(watched.map((row) => row.category_id), [5, 4, 3, 2]);
});
