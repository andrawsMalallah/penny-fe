import type { AccountOpening, BudgetRow, Transaction } from '../api/types';
import { computePercentRatio, parseDecimalToBigInt, type CurrencyCode } from './money';

/** Overview and Budgets warn from this share of a budget on. */
export const NEAR_LIMIT_PERCENT = 80;

export interface BalanceChange {
  accountId: number;
  accountName: string;
  currency: CurrencyCode;
  /** Signed: negative when money leaves the account. */
  amount: string;
}

export type MoneyMovement = Pick<
  Transaction,
  'kind' | 'account' | 'account_name' | 'currency' | 'amount'
> &
  Partial<Pick<Transaction, 'destination' | 'destination_name' | 'received_amount'>>;

/** What each balance gains or loses when a recorded movement is deleted. */
export function changesFromDeleting(movement: MoneyMovement): BalanceChange[] {
  const source = {
    accountId: movement.account,
    accountName: movement.account_name,
    currency: movement.currency,
  };
  if (movement.kind === 'income' || movement.kind === 'debt_in') {
    return [{ ...source, amount: `-${movement.amount}` }];
  }
  const changes: BalanceChange[] = [{ ...source, amount: movement.amount }];
  if (movement.kind === 'transfer' && movement.destination) {
    changes.push({
      accountId: movement.destination,
      accountName: movement.destination_name ?? '',
      currency: movement.currency,
      amount: `-${movement.amount}`,
    });
  }
  if (movement.kind === 'exchange' && movement.received_amount) {
    changes.push({
      ...source,
      currency: movement.currency === 'IQD' ? 'USD' : 'IQD',
      amount: `-${movement.received_amount}`,
    });
  }
  return changes;
}

/** Records of an archived account cannot change until that account is restored. */
export function isLockedRecord(record: {
  account_archived?: boolean;
  destination_archived?: boolean;
}): boolean {
  return Boolean(record.account_archived || record.destination_archived);
}

/** Budgets over their limit first, then those closest to it. */
export function budgetsNeedingAttention(budgets: BudgetRow[]): BudgetRow[] {
  const isOver = (budget: BudgetRow) => budget.IQD.over || budget.USD.over;
  const percentUsed = (budget: BudgetRow) =>
    Math.max(
      computePercentRatio(budget.IQD.spent, budget.IQD.limit),
      computePercentRatio(budget.USD.spent, budget.USD.limit)
    );
  return budgets
    .filter((budget) => isOver(budget) || percentUsed(budget) >= NEAR_LIMIT_PERCENT)
    .sort(
      (first, second) =>
        Number(isOver(second)) - Number(isOver(first)) || percentUsed(second) - percentUsed(first)
    );
}

/** The form leaves out empty decimals, so equal amounts can be written differently. */
function isSameAmount(typed: string, saved: string): boolean {
  const amount = parseDecimalToBigInt(typed, 2);
  // An unreadable amount counts as changed, so the server can refuse it.
  return amount !== null && amount === parseDecimalToBigInt(saved, 2);
}

/** The corrected opening fields only, so an ordinary rename leaves the account history alone. */
export function changedOpening(
  opening: Pick<AccountOpening, 'iqd' | 'usd' | 'effective_date'>,
  form: { iqd: string; usd: string; date: string }
): { opening_iqd?: string; opening_usd?: string; opening_date?: string } {
  const iqd = form.iqd.trim() || '0.00';
  const usd = form.usd.trim() || '0.00';
  return {
    ...(!isSameAmount(iqd, opening.iqd) && { opening_iqd: iqd }),
    ...(!isSameAmount(usd, opening.usd) && { opening_usd: usd }),
    ...(form.date !== opening.effective_date && { opening_date: form.date }),
  };
}
