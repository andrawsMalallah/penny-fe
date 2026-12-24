import { ArrowDownLeft, ArrowLeftRight, HandCoins, RefreshCw } from 'lucide-react';
import type { Transaction } from '../../api/types';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { ListRow } from '../../components/ui/ListRow';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import type { CurrencyCode } from '../../utils/money';
import { CategoryMark } from '../categories/CategoryMark';

const KIND_ICONS = {
  income: ArrowDownLeft,
  transfer: ArrowLeftRight,
  exchange: RefreshCw,
  debt_in: HandCoins,
  debt_out: HandCoins,
};

/** What an entry is called in a list: its category, its person, or its kind. */
export function useEntryTitle() {
  const { t, categoryLabel } = useI18n();
  return (entry: Transaction) => {
    if (entry.kind === 'expense') {
      return categoryLabel({
        name_en: entry.category_name_en,
        name_ar: entry.category_name_ar,
        name: entry.category_name,
      });
    }
    return entry.debt_person_name || t.activity.kinds[entry.kind];
  };
}

function EntryMark({ entry }: { entry: Transaction }) {
  const titleOf = useEntryTitle();
  if (entry.kind === 'expense') {
    return <CategoryMark icon={entry.category_icon} name={titleOf(entry)} />;
  }
  const Icon = KIND_ICONS[entry.kind];
  return <span className="penny-mark" aria-hidden="true"><Icon className="w-5 h-5" /></span>;
}

/** Money coming in is green with a plus sign; everything else is plain. */
export function EntryAmount({ entry }: { entry: Transaction }) {
  const comesIn = entry.kind === 'income' || entry.kind === 'debt_in';
  const receivedCurrency: CurrencyCode = entry.currency === 'IQD' ? 'USD' : 'IQD';
  return (
    <>
      <CurrencyAmount
        amount={entry.amount} currency={entry.currency}
        tone={comesIn ? 'positive' : 'inherit'} showSign={comesIn}
      />
      {entry.kind === 'exchange' && entry.received_amount && (
        <span className="block text-sm font-normal text-muted">
          <CurrencyAmount amount={entry.received_amount} currency={receivedCurrency} showSign />
        </span>
      )}
    </>
  );
}

interface EntryRowProps {
  entry: Transaction;
  /** Leave the date out where a heading above already gives it. */
  showsDate?: boolean;
  onOpen: () => void;
}

export function EntryRow({ entry, showsDate = false, onOpen }: EntryRowProps) {
  const { t, language, dir } = useI18n();
  const titleOf = useEntryTitle();
  const arrow = dir === 'rtl' ? '←' : '→';
  const detail = joinDetails([
    entry.debt_person_name ? t.activity.kinds[entry.kind] : null,
    entry.destination_name ? `${entry.account_name} ${arrow} ${entry.destination_name}` : entry.account_name,
    showsDate ? formatDisplayDate(entry.date, language) : null,
    entry.note || null,
  ]);

  return (
    <ListRow
      mark={<EntryMark entry={entry} />}
      title={titleOf(entry)}
      detail={detail}
      end={<EntryAmount entry={entry} />}
      onOpen={onOpen}
    />
  );
}
