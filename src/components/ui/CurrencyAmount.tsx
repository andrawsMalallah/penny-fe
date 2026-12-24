import { formatMoney, type CurrencyCode } from '../../utils/money';
import { useI18n } from '../../i18n/useI18n';

interface CurrencyAmountProps {
  amount: string | null | undefined;
  currency: CurrencyCode;
  showSign?: boolean;
  /** `positive` is money coming in; `danger` is for problems only, never an ordinary expense. */
  tone?: 'inherit' | 'positive' | 'danger';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<CurrencyAmountProps['tone']>, string> = {
  inherit: '',
  positive: 'text-positive',
  danger: 'text-danger',
};

export function CurrencyAmount({
  amount, currency, showSign = false, tone = 'inherit', className = '',
}: CurrencyAmountProps) {
  const { language } = useI18n();
  return (
    <span dir="ltr" className={`penny-amount ${TONE_CLASSES[tone]} ${className}`}>
      {formatMoney(amount, currency, language, { showSign })}
    </span>
  );
}
