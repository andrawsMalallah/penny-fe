import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { Account, AccountGroup, ExpenseCategory } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { Modal } from '../../components/ui/Modal';
import { LoadingRows } from '../../components/ui/PageHeader';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { loadAllPages } from '../../utils/loadPages';
import { formatMoney, isPositiveDecimal, type CurrencyCode } from '../../utils/money';
import { buildHashRoute, type ParsedRoute } from '../../utils/router';
import { TransactionModal } from '../activity/TransactionModal';

export type ArchiveTarget =
  | { type: 'account'; account: Account }
  | { type: 'group'; group: AccountGroup }
  | { type: 'category'; category: ExpenseCategory };

interface ArchiveDialogProps {
  target: ArchiveTarget;
  onClose: () => void;
  onArchived: () => void | Promise<void>;
  /** Money was moved out of the account, which stays open. */
  onMoneyMoved?: () => void | Promise<void>;
}

/** The count is complete, while the names can be only the first few. */
interface NamedBlockers {
  names: string[];
  count: number;
}

interface Blockers {
  money: Array<{ currency: CurrencyCode; amount: string }>;
  accounts: NamedBlockers;
  plans: NamedBlockers;
  debts: NamedBlockers;
  hasBudget: boolean;
}

/** As many names as the server lists for plans and debts. */
const NAMES_SHOWN = 5;
const NO_NAMES: NamedBlockers = { names: [], count: 0 };
const NOTHING_BLOCKS: Blockers = {
  money: [], accounts: NO_NAMES, plans: NO_NAMES, debts: NO_NAMES, hasBudget: false,
};

async function findBlockers(target: ArchiveTarget): Promise<Blockers> {
  if (target.type === 'group') {
    const accounts = await loadAllPages((page) =>
      accountsApi.listAccounts({ archived: 'false', group: target.group.id, page })
    );
    const names = accounts.slice(0, NAMES_SHOWN).map((account) => account.name);
    return { ...NOTHING_BLOCKS, accounts: { names, count: accounts.length } };
  }
  if (target.type === 'category') {
    const found = await accountsApi.getCategoryArchiveBlockers(target.category.id);
    return {
      ...NOTHING_BLOCKS,
      plans: { names: found.plans, count: found.plan_count },
      hasBudget: found.has_budget,
    };
  }
  const found = await accountsApi.getAccountArchiveBlockers(target.account.id);
  const balances = [
    { currency: 'IQD', amount: found.balance_iqd },
    { currency: 'USD', amount: found.balance_usd },
  ] as const;
  return {
    ...NOTHING_BLOCKS,
    money: balances.filter((balance) => isPositiveDecimal(balance.amount)),
    plans: { names: found.plans, count: found.plan_count },
    debts: { names: found.debts, count: found.debt_count },
  };
}

function archive(target: ArchiveTarget): Promise<unknown> {
  if (target.type === 'group') return accountsApi.archiveGroup(target.group.id, true);
  if (target.type === 'category') return accountsApi.archiveCategory(target.category.id, true);
  return accountsApi.archiveAccount(target.account.id, true);
}

/** Checks whether something can be archived, then offers it or lists what comes first. */
export function ArchiveDialog({ target, onClose, onArchived, onMoneyMoved }: ArchiveDialogProps) {
  const { t, language, format, categoryLabel } = useI18n();
  const { showNotice } = useNotice();
  const [blockers, setBlockers] = useState<Blockers | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [moneyToMove, setMoneyToMove] = useState<Blockers['money'][number] | null>(null);

  const loadBlockers = useCallback(async () => {
    setError(null);
    setBlockers(null);
    try {
      setBlockers(await findBlockers(target));
    } catch (err) {
      setError(err);
    }
  }, [target]);

  useEffect(() => {
    void loadBlockers();
  }, [loadBlockers]);

  const handleArchive = async () => {
    setBusy(true);
    setError(null);
    try {
      await archive(target);
    } catch (err) {
      setError(err);
      setBusy(false);
      return;
    }
    onClose();
    await onArchived();
    showNotice(t.notices.archived[target.type]);
  };

  const listNames = ({ names, count }: NamedBlockers) => {
    const listed = names.join(language === 'ar' ? '، ' : ', ');
    return count > names.length
      ? format(t.accounts.namesAndMore, { names: listed, count: count - names.length })
      : listed;
  };
  const row = (title: string, detail: string, action: ReactNode) => (
    <li key={title} className="py-2.5 flex items-center gap-3">
      <span className="flex-1 min-w-0">
        <span className="penny-row-title">{title}</span>
        <span className="penny-row-detail">{detail}</span>
      </span>
      {action}
    </li>
  );
  const pageLink = (label: string, route: Pick<ParsedRoute, 'name'> & Partial<ParsedRoute>) => (
    <a href={buildHashRoute(route)} aria-label={label} className="penny-button penny-button-outline shrink-0">
      {t.accounts.open}
    </a>
  );

  const isBlocked = blockers !== null && (
    blockers.money.length > 0 || blockers.accounts.count > 0 || blockers.plans.count > 0
    || blockers.debts.count > 0 || blockers.hasBudget
  );
  const canArchive = blockers !== null && !isBlocked;
  let name: string;
  let consequence: string;
  if (target.type === 'account') {
    name = target.account.name;
    consequence = t.accounts.archiveAccountConfirmBody;
  } else if (target.type === 'group') {
    name = target.group.name;
    consequence = t.accounts.archiveGroupConfirmBody;
  } else {
    name = categoryLabel(target.category);
    consequence = t.accounts.archiveCategoryConfirmBody;
  }

  return (
    <>
      <Modal
        // Only one dialog at a time may hold the keyboard focus.
        open={!moneyToMove}
        onClose={busy ? () => {} : onClose}
        title={format(t.accounts.archiveConfirmTitle, { name })}
        subtitle={isBlocked ? t.accounts.archiveBlockedIntro : undefined}
        size="sm"
        showsNotice
        footer={canArchive && (
          <>
            <Button busy={busy} onClick={() => void handleArchive()}>{t.common.archive}</Button>
            <Button variant="outline" disabled={busy} onClick={onClose}>{t.common.cancel}</Button>
          </>
        )}
      >
        <ErrorAlert error={error} onRetry={() => void loadBlockers()} />
        {!blockers && !error && <LoadingRows rows={2} />}
        {canArchive && <p>{consequence}</p>}
        {isBlocked && (
          <ul className="penny-rows">
            {blockers.money.map((money) => {
              const amount = formatMoney(money.amount, money.currency, language);
              return row(amount, t.accounts.blockedByMoney, (
                <Button
                  className="shrink-0" aria-label={`${t.accounts.move}: ${amount}`}
                  onClick={() => setMoneyToMove(money)}
                >
                  {t.accounts.move}
                </Button>
              ));
            })}
            {target.type === 'group' && blockers.accounts.count > 0 && row(
              t.accounts.blockedByAccounts, listNames(blockers.accounts),
              pageLink(t.accounts.openAccounts, { name: 'accounts', groupId: target.group.id })
            )}
            {blockers.plans.count > 0 && row(
              t.accounts.blockedByPlans, listNames(blockers.plans),
              pageLink(t.accounts.openRecurring, {
                name: 'recurring',
                accountId: target.type === 'account' ? target.account.id : undefined,
                categoryId: target.type === 'category' ? target.category.id : undefined,
              })
            )}
            {blockers.debts.count > 0 && row(
              t.accounts.blockedByDebts, listNames(blockers.debts),
              pageLink(t.accounts.openDebts, { name: 'debts' })
            )}
            {blockers.hasBudget && row(
              t.accounts.blockedByBudget, t.accounts.blockedByBudgetMonths,
              pageLink(t.accounts.openBudgets, { name: 'budgets' })
            )}
          </ul>
        )}
      </Modal>

      {moneyToMove && target.type === 'account' && (
        <TransactionModal
          open
          onClose={() => setMoneyToMove(null)}
          prefill={{ kind: 'transfer', account: target.account.id, ...moneyToMove }}
          customTitle={t.accounts.moveMoney}
          onSaved={async () => {
            await Promise.all([loadBlockers(), onMoneyMoved?.()]);
          }}
        />
      )}
    </>
  );
}
