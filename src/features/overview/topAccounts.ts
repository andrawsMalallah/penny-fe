import type { Account } from '../../api/types';
import { parseDecimalToBigInt } from '../../utils/money';

/** Dinars and dollars added as plain numbers. It only orders accounts and is never shown. */
function plainTotal(account: Account): bigint {
  return (parseDecimalToBigInt(account.balance_iqd, 2) ?? 0n)
    + (parseDecimalToBigInt(account.balance_usd, 2) ?? 0n);
}

/** The accounts holding the most money, most first; equal ones keep their order. */
export function accountsWithMostMoney(accounts: Account[], shown: number): Account[] {
  return [...accounts]
    .sort((first, second) => {
      const difference = plainTotal(second) - plainTotal(first);
      return difference > 0n ? 1 : difference < 0n ? -1 : 0;
    })
    .slice(0, shown);
}
