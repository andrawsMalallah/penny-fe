import { accountsApi } from '../../api/endpoints';
import type { ExpenseCategory } from '../../api/types';
import { ScrollingChoices } from '../../components/ui/ScrollingChoices';
import { useAllChoices, useSelectedChoice } from '../../components/ui/useAllChoices';
import { useI18n } from '../../i18n/useI18n';
import { buildHashRoute } from '../../utils/router';
import { CategoryMark } from './CategoryMark';

interface CategoryPickerProps {
  id: string;
  value: string;
  onChange: (categoryId: string) => void;
  error?: string;
}

/** Expense categories as icons to press. */
export function CategoryPicker({ id, value, onChange, error }: CategoryPickerProps) {
  const { t, categoryLabel } = useI18n();
  const list = useAllChoices<ExpenseCategory>((page) =>
    accountsApi.listCategories({ archived: 'false', page })
  );
  const { choices } = useSelectedChoice(list, value, accountsApi.getCategory);

  return (
    <ScrollingChoices
      id={id} label={t.common.category} list={list} choices={choices}
      value={value} onChange={onChange} error={error}
      getLabel={categoryLabel}
      getMark={(category) => <CategoryMark icon={category.icon} name={categoryLabel(category)} />}
      whenNone={
        <>
          {t.accounts.noCategories}{' '}
          <a href={buildHashRoute({ name: 'categories' })} className="penny-link">{t.accounts.newCategory}</a>
        </>
      }
    />
  );
}
