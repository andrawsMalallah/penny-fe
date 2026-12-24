import type { DayTotals } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { useI18n } from '../../i18n/useI18n';
import { formatDayHeading, shiftDays, todayYMD } from '../../utils/date';
import { isPositiveDecimal } from '../../utils/money';

/** The day above its entries, with what came in and went out that day. */
export function DayHeading({ date, totals }: { date: string; totals: DayTotals | null }) {
  const { t, language } = useI18n();
  const today = todayYMD();
  const name =
    date === today ? t.common.today
      : date === shiftDays(today, -1) ? t.common.yesterday
        : formatDayHeading(date, today, language);

  return (
    <div className="penny-day-heading">
      <h2>{name}</h2>
      {totals && (
        <p className="flex flex-wrap justify-end gap-x-3">
          {(['IQD', 'USD'] as const).flatMap((currency) => {
            const { income, expense } = totals[currency];
            return [
              isPositiveDecimal(income) && (
                <CurrencyAmount
                  key={`${currency}-income`} amount={income} currency={currency}
                  tone="positive" showSign
                />
              ),
              isPositiveDecimal(expense) && (
                <CurrencyAmount key={`${currency}-expense`} amount={`-${expense}`} currency={currency} />
              ),
            ];
          })}
        </p>
      )}
    </div>
  );
}
