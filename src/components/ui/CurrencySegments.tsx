import { useI18n } from '../../i18n/useI18n';
import type { CurrencyCode } from '../../utils/money';
import { Segments } from './Segments';

interface CurrencySegmentsProps {
  value: CurrencyCode;
  onChange: (currency: CurrencyCode) => void;
}

/** The currency choice, sized to sit beside an amount. */
export function CurrencySegments({ value, onChange }: CurrencySegmentsProps) {
  const { t } = useI18n();
  return (
    <div className="w-32 shrink-0">
      <Segments
        label={t.common.currency}
        options={[{ value: 'IQD', label: 'IQD' }, { value: 'USD', label: 'USD' }]}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
