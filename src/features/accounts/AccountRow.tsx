import React from 'react';
import type { Account } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { ListRow } from '../../components/ui/ListRow';
import { Meter } from '../../components/ui/Meter';
import { MoneyPair } from '../../components/ui/MoneyPair';
import { useI18n } from '../../i18n/useI18n';
import { computePercentRatio, isPositiveDecimal } from '../../utils/money';

interface AccountRowProps {
  account: Account;
  detail?: string | null;
  onOpen: () => void;
  actions?: React.ReactNode;
}

/** An account with both balances and how far its savings targets are. */
export function AccountRow({ account, detail, onOpen, actions }: AccountRowProps) {
  const { t } = useI18n();
  const targets = ([
    { currency: 'IQD', target: account.target_iqd, balance: account.balance_iqd },
    { currency: 'USD', target: account.target_usd, balance: account.balance_usd },
  ] as const).filter((goal) => isPositiveDecimal(goal.target));

  return (
    <ListRow
      title={account.name}
      detail={detail}
      end={<MoneyPair iqd={account.balance_iqd} usd={account.balance_usd} />}
      onOpen={onOpen}
      actions={actions}
    >
      {targets.map(({ currency, target, balance }) => {
        const percent = computePercentRatio(balance, target);
        return (
          <span key={currency} className="block mt-2 space-y-1">
            <span className="flex flex-wrap justify-between gap-x-3 text-[0.8125rem] text-muted">
              <span>{t.overview.targetProgress} <CurrencyAmount amount={target} currency={currency} /></span>
              <span className="tabular-nums">{percent}%</span>
            </span>
            <Meter percent={percent} label={`${t.overview.targetProgress} ${account.name} ${currency}`} />
          </span>
        );
      })}
    </ListRow>
  );
}
