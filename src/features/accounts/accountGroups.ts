import type { Account, AccountGroup } from '../../api/types';

export interface AccountSection {
  /** Null for the accounts that are in no group. */
  group: AccountGroup | null;
  accounts: Account[];
}

/** The accounts under their groups, with those in no group last. Empty groups are left out. */
export function accountsByGroup(
  accounts: Account[],
  groups: AccountGroup[],
  archived: boolean,
  search = ''
): AccountSection[] {
  const wanted = search.trim().toLocaleLowerCase();
  const isWanted = (name: string) => name.toLocaleLowerCase().includes(wanted);
  const listed = accounts.filter((account) => account.archived === archived);

  const sections: AccountSection[] = groups
    .map((group) => ({
      group,
      accounts: listed.filter(
        (account) => account.group === group.id && (isWanted(group.name) || isWanted(account.name))
      ),
    }))
    .filter((section) => section.accounts.length > 0);
  const ungrouped = listed.filter((account) => account.group === null && isWanted(account.name));
  return ungrouped.length > 0 ? [...sections, { group: null, accounts: ungrouped }] : sections;
}

/** An active group holds active accounts; an archived one can only hold archived accounts. */
export function accountNamesInGroup(accounts: Account[], group: AccountGroup): string[] {
  return accounts
    .filter((account) => account.group === group.id && account.archived === group.archived)
    .map((account) => account.name);
}
