import type { Debt } from '../../api/types';

export interface PersonGroup {
  person: number;
  name: string;
  debts: Debt[];
}

/** Splits debts, already sorted by person, into people with their debts. */
export function groupByPerson(debts: Debt[]): PersonGroup[] {
  const groups: PersonGroup[] = [];
  for (const debt of debts) {
    const current = groups.at(-1);
    if (current?.person === debt.person) current.debts.push(debt);
    else groups.push({ person: debt.person, name: debt.person_name, debts: [debt] });
  }
  return groups;
}
