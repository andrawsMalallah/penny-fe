import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { Meter } from '../../components/ui/Meter';
import { computePercentRatio, isPositiveDecimal, type CurrencyCode } from '../../utils/money';

interface SpendingBarProps {
  name: string;
  spent: string;
  /** Everything spent in this currency; the bar is the category's share of it. */
  total: string;
  currency: CurrencyCode;
}

export function SpendingBar({ name, spent, total, currency }: SpendingBarProps) {
  if (!isPositiveDecimal(spent)) return null;
  const percent = computePercentRatio(spent, total);
  return (
    <span className="block mt-1.5 space-y-1">
      <span className="flex flex-wrap justify-between gap-x-3 text-sm">
        <CurrencyAmount amount={spent} currency={currency} className="font-semibold" />
        <span className="text-muted tabular-nums" dir="ltr">{percent < 1 ? '<1' : percent}%</span>
      </span>
      <Meter percent={percent} label={`${name} ${currency}`} />
    </span>
  );
}
