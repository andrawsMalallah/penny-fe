import { LayoutGrid } from 'lucide-react';
import { accountsApi } from '../../api/endpoints';
import type { ExpenseCategory } from '../../api/types';
import { ScrollingChoices } from '../../components/ui/ScrollingChoices';
import { useAllChoices, useSelectedChoice } from '../../components/ui/useAllChoices';
import { useI18n } from '../../i18n/useI18n';
import { CategoryMark } from './CategoryMark';

interface CategoryFilterFieldProps {
  id: string;
  value: string;
  onChange: (categoryId: string) => void;
}

/** One category, archived ones included, or all of them. */
export function CategoryFilterField({ id, value, onChange }: CategoryFilterFieldProps) {
  const { t, categoryLabel } = useI18n();
  const list = useAllChoices<ExpenseCategory>((page) =>
    accountsApi.listCategories({ archived: 'all', page })
  );
  const { choices } = useSelectedChoice(list, value, accountsApi.getCategory);

  return (
    <ScrollingChoices
      id={id} label={t.common.category} list={list} choices={choices}
      value={value} onChange={onChange}
      getLabel={categoryLabel}
      getMark={(category) => <CategoryMark icon={category.icon} name={categoryLabel(category)} />}
      emptyChoice={{
        label: t.common.all,
        mark: <span className="penny-mark" aria-hidden="true"><LayoutGrid className="w-5 h-5" /></span>,
      }}
      whenNone={t.common.noData}
    />
  );
}
