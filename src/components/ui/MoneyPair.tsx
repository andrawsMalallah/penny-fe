import { compareDecimals } from '../../utils/money';
import { CurrencyAmount } from './CurrencyAmount';

interface MoneyPairProps {
  iqd: string;
  usd: string;
  tone?: 'inherit' | 'positive' | 'danger';
  showSign?: boolean;
}

/** Both currencies under each other, never added up. A currency with nothing in it is left out. */
export function MoneyPair({ iqd, usd, tone, showSign }: MoneyPairProps) {
  const hasUsd = compareDecimals(usd, '0') !== 0;
  const hasIqd = compareDecimals(iqd, '0') !== 0 || !hasUsd;
  return (
    <>
      {hasIqd && (
        <span className="block"><CurrencyAmount amount={iqd} currency="IQD" tone={tone} showSign={showSign} /></span>
      )}
      {hasUsd && (
        <span className="block"><CurrencyAmount amount={usd} currency="USD" tone={tone} showSign={showSign} /></span>
      )}
    </>
  );
}
