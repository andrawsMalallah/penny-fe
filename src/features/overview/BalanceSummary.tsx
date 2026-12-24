import type { AnalyticsSummaryResponse } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { Figure } from '../../components/ui/Figure';
import { MoneyPair } from '../../components/ui/MoneyPair';
import { useI18n } from '../../i18n/useI18n';
import { formatMonthName } from '../../utils/date';
import { isPositiveDecimal } from '../../utils/money';

/** All money in the accounts, then what came in, went out and is still owed. */
export function BalanceSummary({ summary }: { summary: AnalyticsSummaryResponse }) {
  const { t, language, format } = useI18n();
  const { position, flow } = summary;
  const month = formatMonthName(summary.start.slice(0, 7), language);
  const hasArchivedMoney =
    isPositiveDecimal(position.IQD.archived) || isPositiveDecimal(position.USD.archived);

  return (
    <section aria-label={t.overview.totalHoldings}>
      <p className="text-sm text-muted">{t.overview.totalHoldings}</p>
      <p className="penny-balance"><CurrencyAmount amount={position.IQD.holdings} currency="IQD" /></p>
      <p className="text-xl font-semibold mt-0.5">
        <CurrencyAmount amount={position.USD.holdings} currency="USD" />
      </p>
      <dl className="penny-figures">
        <Figure label={format(t.overview.incomeIn, { month })}>
          <MoneyPair iqd={flow.IQD.income} usd={flow.USD.income} tone="positive" showSign />
        </Figure>
        <Figure label={format(t.overview.spentIn, { month })}>
          <MoneyPair iqd={flow.IQD.expense} usd={flow.USD.expense} />
        </Figure>
        <Figure label={t.overview.netDifference}>
          <MoneyPair iqd={flow.IQD.difference} usd={flow.USD.difference} showSign />
        </Figure>
        <Figure label={t.debts.directions.owed_to_me}>
          <MoneyPair iqd={position.IQD.owed_to_me} usd={position.USD.owed_to_me} />
        </Figure>
        <Figure label={t.debts.directions.i_owe}>
          <MoneyPair iqd={position.IQD.i_owe} usd={position.USD.i_owe} />
        </Figure>
        {hasArchivedMoney && (
          <Figure label={t.overview.inArchivedAccounts}>
            <MoneyPair iqd={position.IQD.archived} usd={position.USD.archived} />
          </Figure>
        )}
      </dl>
    </section>
  );
}
