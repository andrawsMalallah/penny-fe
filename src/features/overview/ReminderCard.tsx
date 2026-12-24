import type { ReactNode } from 'react';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { ListRow } from '../../components/ui/ListRow';
import type { CurrencyCode } from '../../utils/money';

interface ReminderCardProps {
  name: string;
  /** What the money is, such as "Borrowed" or "Expense". */
  detail: string;
  dateLabel: ReactNode;
  amount: string;
  currency: CurrencyCode;
  onOpen: () => void;
}

/** One thing waiting for the user on Overview. */
export function ReminderCard({ name, detail, dateLabel, amount, currency, onOpen }: ReminderCardProps) {
  return (
    <ListRow
      title={name}
      detail={detail}
      end={<CurrencyAmount amount={amount} currency={currency} />}
      onOpen={onOpen}
    >
      {dateLabel}
    </ListRow>
  );
}
