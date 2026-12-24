import type { BudgetRow } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { Meter } from '../../components/ui/Meter';
import { useI18n } from '../../i18n/useI18n';
import { computePercentRatio, isPositiveDecimal } from '../../utils/money';
import { NEAR_LIMIT_PERCENT } from '../../utils/moneyRecords';

/** Spent, limit and what is left of one category, for each currency on its own. */
export function BudgetUsage({ budget, name }: { budget: BudgetRow; name: string }) {
  const { t } = useI18n();
  return (['IQD', 'USD'] as const).map((currency) => {
    const { limit, spent, remaining, over } = budget[currency];
    if (limit === null) {
      if (!isPositiveDecimal(spent)) return null;
      return (
        <span key={currency} className="block mt-1.5 text-sm text-muted">
          {t.budgets.spent} <CurrencyAmount amount={spent} currency={currency} /> · {t.budgets.noLimitSet}
        </span>
      );
    }
    const percent = computePercentRatio(spent, limit);
    const tone = over ? 'danger' : percent >= NEAR_LIMIT_PERCENT ? 'warn' : 'normal';
    return (
      <span key={currency} className="block mt-1.5 space-y-1">
        <span className="flex flex-wrap justify-between gap-x-3 text-sm">
          <span className="text-muted">
            <CurrencyAmount amount={spent} currency={currency} /> / <CurrencyAmount amount={limit} currency={currency} />
          </span>
          <span className={`font-semibold ${over ? 'text-danger' : tone === 'warn' ? 'text-warn' : ''}`}>
            {over ? t.budgets.exceededBy : t.budgets.remaining}{' '}
            <CurrencyAmount amount={(remaining ?? '0').replace('-', '')} currency={currency} />
          </span>
        </span>
        <Meter percent={percent} tone={tone} label={`${name} ${currency}`} />
      </span>
    );
  });
}
