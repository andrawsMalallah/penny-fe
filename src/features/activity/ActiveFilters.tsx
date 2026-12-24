import { accountsApi } from '../../api/endpoints';
import { FilterChips, type FilterChip } from '../../components/ui/FilterChips';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate } from '../../utils/date';
import type { ActivityFilters } from '../../utils/router';
import { useLoaded } from '../../utils/useLoaded';

interface ActiveFiltersProps {
  filters: ActivityFilters;
  onChange: (changes: Partial<ActivityFilters>) => void;
}

/** Activity's filters by name, such as the account that was opened. */
export function ActiveFilters({ filters, onChange }: ActiveFiltersProps) {
  const { t, language, categoryLabel } = useI18n();
  const { account, category, currency, start, end } = filters;
  const names = useLoaded(
    async () => {
      const [accountRecord, categoryRecord] = await Promise.all([
        account ? accountsApi.getAccount(Number(account)) : null,
        category ? accountsApi.getCategory(Number(category)) : null,
      ]);
      return { account: accountRecord, category: categoryRecord };
    },
    `${account}/${category}`
  );

  const chips: FilterChip[] = [];
  const add = (key: keyof ActivityFilters, label: string) =>
    chips.push({ key, label, onRemove: () => onChange({ [key]: '' }) });
  // The name follows once it has loaded.
  if (account) add('account', names.data?.account?.name ?? t.common.account);
  if (category) {
    const record = names.data?.category;
    add('category', record ? categoryLabel(record) : t.common.category);
  }
  if (currency) add('currency', currency);
  if (start) add('start', `${t.activity.startDate}: ${formatDisplayDate(start, language)}`);
  if (end) add('end', `${t.activity.endDate}: ${formatDisplayDate(end, language)}`);
  return <FilterChips chips={chips} />;
}
