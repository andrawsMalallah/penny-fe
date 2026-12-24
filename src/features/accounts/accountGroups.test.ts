import assert from 'node:assert/strict';
import test from 'node:test';
import type { Account, AccountGroup } from '../../api/types';
import { accountNamesInGroup, accountsByGroup } from './accountGroups';

const account = (id: number, name: string, group: number | null, archived = false) =>
  ({ id, name, group, archived }) as Account;
const groups: AccountGroup[] = [
  { id: 1, name: 'Bank', archived: false },
  { id: 2, name: 'Empty', archived: false },
  { id: 3, name: 'Old', archived: true },
];
const accounts = [
  account(1, 'Salary', 1),
  account(2, 'Closed', 1, true),
  account(3, 'Wallet', null),
  account(4, 'Past', 3, true),
];
const names = (archived: boolean, search?: string) =>
  accountsByGroup(accounts, groups, archived, search).map((section) => [
    section.group?.name ?? null,
    section.accounts.map(({ name }) => name),
  ]);

test('lists active accounts under their groups, without empty groups and with ungrouped ones last', () => {
  assert.deepEqual(names(false), [['Bank', ['Salary']], [null, ['Wallet']]]);
});

test('shows archived accounts under active and archived groups', () => {
  assert.deepEqual(names(true), [['Bank', ['Closed']], ['Old', ['Past']]]);
});

test('searches account and group names', () => {
  assert.deepEqual(names(false, ' wall '), [[null, ['Wallet']]]);
  assert.deepEqual(names(false, 'bank'), [['Bank', ['Salary']]]);
});

test('names the accounts of a group in the same state as the group', () => {
  const namesIn = (index: number) => accountNamesInGroup(accounts, groups[index]);
  assert.deepEqual([namesIn(0), namesIn(1), namesIn(2)], [['Salary'], [], ['Past']]);
});
