import assert from 'node:assert/strict';
import test from 'node:test';
import type { Account } from '../../api/types';
import { accountsWithMostMoney } from './topAccounts';

const account = (name: string, iqd: string, usd: string) =>
  ({ name, balance_iqd: iqd, balance_usd: usd }) as Account;
const names = (accounts: Account[]) => accounts.map(({ name }) => name);

test('orders accounts by dinars plus dollars, without an exchange rate', () => {
  const accounts = [
    account('Empty', '0.00', '0.00'),
    account('Dollars', '0.00', '900.00'),
    account('Both', '500.00', '500.50'),
    account('Dinars', '250000.00', '0.00'),
  ];
  assert.deepEqual(names(accountsWithMostMoney(accounts, 5)), ['Dinars', 'Both', 'Dollars', 'Empty']);
  assert.deepEqual(names(accountsWithMostMoney(accounts, 2)), ['Dinars', 'Both']);
});

test('keeps the order of equal accounts and tells very large amounts apart', () => {
  const accounts = [
    account('First', '9007199254740993.01', '0.00'),
    account('Second', '9007199254740993.01', '0.00'),
    account('Largest', '9007199254740993.02', '0.00'),
  ];
  assert.deepEqual(names(accountsWithMostMoney(accounts, 5)), ['Largest', 'First', 'Second']);
});
