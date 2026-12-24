import test from 'node:test';
import assert from 'node:assert/strict';
import { debtsApi, recurringApi, transactionsApi } from './endpoints';
import { createFormRequestId } from './formRequestId';

function numberedIds() {
  let calls = 0;
  return async () => `request-${(calls += 1)}`;
}

test('submitting an open form again reuses its request ID', async () => {
  const requestId = createFormRequestId(numberedIds());

  assert.equal(await requestId.get(), await requestId.get());
});

test('opening the form for another entry gets a new request ID', async () => {
  const requestId = createFormRequestId(numberedIds());

  const firstEntry = await requestId.get();
  requestId.startNewEntry();

  assert.notEqual(await requestId.get(), firstEntry);
});

test('a failed request ID lookup can be tried again', async () => {
  let calls = 0;
  const requestId = createFormRequestId(async () => {
    calls += 1;
    if (calls === 1) throw new Error('Offline');
    return 'request-after-retry';
  });

  await assert.rejects(requestId.get());

  assert.equal(await requestId.get(), 'request-after-retry');
});

test('every financial create sends the request ID owned by its form', async (t) => {
  const sentIds: Record<string, string> = {};
  t.mock.method(globalThis, 'fetch', async (url: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      sentIds[url] = JSON.parse(String(options.body)).request_id;
    }
    return Response.json({ csrf_token: 'test-token', remaining: '1.00' });
  });
  const entry = {
    account: 1, amount: '12.50', currency: 'USD', date: '2026-12-24', note: '', timezone: 'UTC',
  } as const;

  await transactionsApi.create({
    ...entry, kind: 'income', destination: null, category: null, exchange_rate: null, received_amount: null,
  }, 'transaction-form');
  await debtsApi.create({ ...entry, person: 1, direction: 'i_owe', origin: 'movement', due_date: null }, 'debt-form');
  await debtsApi.createRepayment(7, entry, 'repayment-form');
  await recurringApi.create({
    ...entry, name: 'Rent', kind: 'income', category: null, frequency: 'monthly',
    start_date: '2026-12-24', end_date: null,
  }, 'recurring-form');

  assert.deepEqual(sentIds, {
    '/api/v1/transactions/': 'transaction-form',
    '/api/v1/debts/': 'debt-form',
    '/api/v1/debts/7/repayments/': 'repayment-form',
    '/api/v1/recurring/': 'recurring-form',
  });
});
