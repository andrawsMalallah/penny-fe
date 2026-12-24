import { useEffect, useState } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { Account } from '../../api/types';
import { useI18n } from '../../i18n/useI18n';
import { addDecimals } from '../../utils/money';
import type { BalanceChange } from '../../utils/moneyRecords';
import { CurrencyAmount } from './CurrencyAmount';

/** Shows each affected account's balance now and after the change being confirmed. */
export function BalanceChangeList({ changes }: { changes: BalanceChange[] }) {
  const { t } = useI18n();
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);
  const accountIds = [...new Set(changes.map((change) => change.accountId))].join(',');

  useEffect(() => {
    let active = true;
    setAccounts(null);
    setFailed(false);
    Promise.all(accountIds.split(',').map((id) => accountsApi.getAccount(Number(id))))
      .then((loaded) => { if (active) setAccounts(loaded); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [accountIds]);

  if (failed) {
    return <p className="text-sm text-muted">{t.common.balancesUnavailable}</p>;
  }

  return (
    <ul className="penny-rows border-y border-line">
      {changes.map((change) => {
        const account = accounts?.find((loaded) => loaded.id === change.accountId);
        const balance = account && (change.currency === 'IQD' ? account.balance_iqd : account.balance_usd);
        return (
          <li key={`${change.accountId}-${change.currency}`} className="py-3 space-y-2">
            <p className="font-semibold break-words">
              {change.accountName}
            </p>
            {balance ? (
              <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div>
                  <dt className="text-sm text-muted">{t.common.balanceNow}</dt>
                  <dd><CurrencyAmount amount={balance} currency={change.currency} /></dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">{t.common.balanceAfterDeleting}</dt>
                  <dd className="font-semibold">
                    <CurrencyAmount amount={addDecimals(balance, change.amount)} currency={change.currency} />
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-muted">{t.common.loading}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
