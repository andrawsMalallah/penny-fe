import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { budgetsApi } from '../../api/endpoints';
import type { BudgetRow } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { MonthSwitcher } from '../../components/ui/MonthSwitcher';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { currentMonthYM } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { CategoryFilterField } from '../categories/CategoryFilterField';
import { CategoryMark } from '../categories/CategoryMark';
import { BudgetDialog } from './BudgetDialog';
import { BudgetUsage } from './BudgetUsage';

const SHORT_LIST = 10;

interface BudgetsPageProps {
  month?: string;
  onChangeMonth: (month: string) => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function BudgetsPage({ month, onChangeMonth, refreshTrigger }: BudgetsPageProps) {
  const { t, categoryLabel } = useI18n();
  const { showNotice } = useNotice();
  const activeMonth = month || currentMonthYM();
  const [category, setCategory] = useState('');
  // A new budget is edited as null; undefined means that the dialog is closed.
  const [edited, setEdited] = useState<BudgetRow | null | undefined>();
  const [toDelete, setToDelete] = useState<BudgetRow | null>(null);
  const budgets = useLoaded(
    () => loadAllPages((page) => budgetsApi.list(activeMonth, page, category)),
    `${activeMonth}/${category}/${refreshTrigger}`
  );

  return (
    <>
      <PageHeader
        title={t.budgets.title}
        actions={<Button onClick={() => setEdited(null)}>{t.budgets.newBudget}</Button>}
      />
      <MonthSwitcher
        centeredOnSmallScreens
        month={activeMonth}
        onChange={onChangeMonth}
      />

      <LoadedContent source={budgets}>
        {(loaded) => (
          <div className="space-y-4">
            {/* A short list of budgets is found faster by looking. */}
            {(category || loaded.length > SHORT_LIST) && (
              <CategoryFilterField
                id="budget-filter-category" value={category} onChange={setCategory}
              />
            )}
            {loaded.length === 0 ? (
              <EmptyState title={category ? t.common.noData : t.budgets.noBudgets} />
            ) : (
              <ul className="penny-rows">
                {loaded.map((budget) => {
                  const name = categoryLabel(budget);
                  return (
                    <ListRow
                      key={budget.category_id}
                      mark={<CategoryMark icon={budget.icon} name={name} />}
                      title={name}
                      detail={joinDetails([
                        budget.recurring && t.budgets.recurringBadge,
                        budget.archived && t.common.archived,
                      ])}
                      actions={
                        !budget.archived && (
                          <RowActions
                            name={name}
                            actions={[
                              { label: t.common.edit, icon: Pencil, onSelect: () => setEdited(budget) },
                              { label: t.common.delete, icon: Trash2, onSelect: () => setToDelete(budget) },
                            ]}
                          />
                        )
                      }
                    >
                      <BudgetUsage budget={budget} name={name} />
                    </ListRow>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </LoadedContent>

      {edited !== undefined && (
        <BudgetDialog
          month={activeMonth}
          budget={edited}
          onClose={() => setEdited(undefined)}
          onSaved={budgets.reload}
        />
      )}
      {toDelete && (
        <ConfirmAction
          title={t.budgets.deleteTitle}
          body={t.budgets.deleteBody}
          confirmLabel={t.common.delete}
          destructive
          action={async () => {
            await budgetsApi.deleteCategoryBudget(toDelete.category_id, activeMonth, toDelete.version);
            await budgets.reload();
            showNotice(t.notices.deleted.budget);
          }}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
