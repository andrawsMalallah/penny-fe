import assert from 'node:assert/strict';
import test from 'node:test';
import type { Debt } from '../../api/types';
import { groupByPerson } from './personGroups';

const debt = (id: number, person: number, name: string) =>
  ({ id, person, person_name: name }) as Debt;

test('each person appears once with their debts in the given order', () => {
  const groups = groupByPerson([debt(3, 7, 'Ali'), debt(1, 7, 'Ali'), debt(2, 4, 'Noor')]);
  assert.deepEqual(
    groups.map((group) => [group.name, group.debts.map((shown) => shown.id)]),
    [['Ali', [3, 1]], ['Noor', [2]]]
  );
});

test('no debts means no people', () => {
  assert.deepEqual(groupByPerson([]), []);
});
