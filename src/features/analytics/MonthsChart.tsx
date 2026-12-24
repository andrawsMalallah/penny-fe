import { useState } from 'react';
import type { AnalyticsTrendPoint } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { useI18n } from '../../i18n/useI18n';
import { formatMonthLabel, formatShortMonth } from '../../utils/date';
import { compareDecimals, computePercentRatio, type CurrencyCode } from '../../utils/money';

/** Income beside spending for the last months. Pressing or pointing at a month shows its amounts. */
export function MonthsChart({ trend, currency }: { trend: AnalyticsTrendPoint[]; currency: CurrencyCode }) {
  const { t, language } = useI18n();
  const [chosenMonth, setChosenMonth] = useState<string | null>(null);
  const shown = trend.find((point) => point.month === chosenMonth) ?? trend[trend.length - 1];
  if (!shown) return null;

  const highest = trend
    .flatMap((point) => [point[currency].income, point[currency].expense])
    .reduce((most, amount) => (compareDecimals(amount, most) > 0 ? amount : most), '0');
  // Small amounts keep a visible sliver, so they do not look like nothing.
  const barHeight = (amount: string) =>
    compareDecimals(amount, '0') > 0 ? `${Math.max(2, computePercentRatio(amount, highest))}%` : '0';

  return (
    <figure className="min-w-0">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{currency}</span>
        <span className="text-sm text-muted">{formatMonthLabel(shown.month, language)}</span>
      </figcaption>
      <dl className="grid grid-cols-2 gap-x-4 mt-1.5" aria-live="polite">
        <div className="min-w-0">
          <dt className="penny-chart-key" data-series="income">{t.overview.income}</dt>
          <dd className="font-semibold break-words">
            <CurrencyAmount amount={shown[currency].income} currency={currency} />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="penny-chart-key" data-series="expense">{t.overview.expenses}</dt>
          <dd className="font-semibold break-words">
            <CurrencyAmount amount={shown[currency].expense} currency={currency} />
          </dd>
        </div>
      </dl>

      <div className="penny-chart" role="group" aria-label={`${t.analytics.sixMonthTrend} ${currency}`}>
        {trend.map((point) => (
          <button
            key={point.month}
            type="button"
            className="penny-chart-month"
            aria-pressed={point.month === shown.month}
            aria-label={formatMonthLabel(point.month, language)}
            onClick={() => setChosenMonth(point.month)}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setChosenMonth(point.month);
            }}
            onFocus={() => setChosenMonth(point.month)}
          >
            <span className="penny-chart-bars">
              <span data-series="income" style={{ height: barHeight(point[currency].income) }} />
              <span data-series="expense" style={{ height: barHeight(point[currency].expense) }} />
            </span>
            <span className="penny-chart-label">{formatShortMonth(point.month, language)}</span>
          </button>
        ))}
      </div>

      <details className="penny-disclosure">
        <summary>{t.analytics.showNumbers}</summary>
        <table className="penny-table">
          <thead>
            <tr>
              <th scope="col">{t.budgets.month}</th>
              <th scope="col">{t.overview.income}</th>
              <th scope="col">{t.overview.expenses}</th>
            </tr>
          </thead>
          <tbody>
            {trend.map((point) => (
              <tr key={point.month}>
                <th scope="row">{formatMonthLabel(point.month, language)}</th>
                <td><CurrencyAmount amount={point[currency].income} currency={currency} /></td>
                <td><CurrencyAmount amount={point[currency].expense} currency={currency} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
