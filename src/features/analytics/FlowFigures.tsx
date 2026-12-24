import type { CurrencyFlowSummary } from '../../api/types';
import { Figure } from '../../components/ui/Figure';
import { MoneyPair } from '../../components/ui/MoneyPair';
import { useI18n } from '../../i18n/useI18n';
import { formatDateRange } from '../../utils/date';
import type { CurrencyCode } from '../../utils/money';

interface FlowFiguresProps {
  flow: Record<CurrencyCode, CurrencyFlowSummary>;
  previousStart: string;
  previousEnd: string;
}

/** Money in, money out and the difference, each with what it was before. */
export function FlowFigures({ flow, previousStart, previousEnd }: FlowFiguresProps) {
  const { t, language, format } = useI18n();
  const figures = [
    { key: 'income', label: t.overview.income, previous: 'previous_income' },
    { key: 'expense', label: t.overview.expenses, previous: 'previous_expense' },
    { key: 'difference', label: t.overview.netDifference, previous: 'previous_difference' },
  ] as const;
  return (
    <section aria-label={t.analytics.flowTitle} className="penny-divided-section">
      <dl className="penny-figures text-xl">
        {figures.map(({ key, label, previous }) => {
          const showSign = key === 'difference';
          return (
            <Figure key={key} label={label}>
              <MoneyPair
                iqd={flow.IQD[key]} usd={flow.USD[key]} showSign={showSign}
                tone={key === 'income' ? 'positive' : 'inherit'}
              />
              <span className="block mt-1 text-sm font-normal text-muted">
                {t.analytics.before}
                <MoneyPair
                  iqd={flow.IQD[previous] ?? '0'} usd={flow.USD[previous] ?? '0'} showSign={showSign}
                />
              </span>
            </Figure>
          );
        })}
      </dl>
      <p className="pb-2.5 text-sm text-muted">
        {format(t.analytics.comparedTo, { dates: formatDateRange(previousStart, previousEnd, language) })}
      </p>
    </section>
  );
}
