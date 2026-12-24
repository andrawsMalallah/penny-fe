import { useRef, useState } from 'react';
import { budgetsApi } from '../../api/endpoints';
import type { BudgetRow } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { FormDialog } from '../../components/ui/FormDialog';
import { Segments } from '../../components/ui/Segments';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { withoutEmptyDecimals } from '../../utils/amountInput';
import { formatMonthLabel } from '../../utils/date';
import { useSaving } from '../../utils/useSaving';
import { CategoryPicker } from '../categories/CategoryPicker';

interface BudgetDialogProps {
  month: string;
  /** The budget to edit, or null to choose a category for a new one. */
  budget: BudgetRow | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

/** Sets a category's limits for a month, with the category chosen in the same form. */
export function BudgetDialog({ month, budget, onClose, onSaved }: BudgetDialogProps) {
  const { t, language, categoryLabel } = useI18n();
  const { showNotice } = useNotice();
  const saving = useSaving();
  const [categoryId, setCategoryId] = useState(String(budget?.category_id ?? ''));
  const [current, setCurrent] = useState(budget);
  const [limitIqd, setLimitIqd] = useState(withoutEmptyDecimals(budget?.IQD.limit ?? ''));
  const [limitUsd, setLimitUsd] = useState(withoutEmptyDecimals(budget?.USD.limit ?? ''));
  const [scope, setScope] = useState<'month' | 'future'>(budget?.recurring ? 'future' : 'month');
  const latestCategory = useRef(categoryId);

  const chooseCategory = async (chosenId: string) => {
    setCategoryId(chosenId);
    latestCategory.current = chosenId;
    setCurrent(null);
    saving.setError(null);
    try {
      // A category may have limits already; they are shown instead of being replaced unseen.
      const existing = await budgetsApi.getCategoryBudget(Number(chosenId), month);
      if (latestCategory.current !== chosenId) return;
      setCurrent(existing);
      if (existing.IQD.limit || existing.USD.limit) {
        setLimitIqd(withoutEmptyDecimals(existing.IQD.limit ?? ''));
        setLimitUsd(withoutEmptyDecimals(existing.USD.limit ?? ''));
        setScope(existing.recurring ? 'future' : 'month');
      }
    } catch (error) {
      if (latestCategory.current === chosenId) saving.setError(error);
    }
  };

  const submit = () => {
    if (!current) return;
    if (!budget && !limitIqd && !limitUsd) {
      saving.setError(new Error(t.budgets.limitRequired));
      return;
    }
    // A category chosen for a new budget can turn out to have one.
    const hadLimits = Boolean(current.IQD.limit || current.USD.limit);
    return saving.save(async () => {
      await budgetsApi.updateCategoryBudget(current.category_id, {
        month,
        version: current.version,
        scope,
        limit_iqd: limitIqd || null,
        limit_usd: limitUsd || null,
      });
      await onSaved();
      onClose();
      showNotice(hadLimits ? t.notices.saved : t.notices.added.budget);
    });
  };

  return (
    <FormDialog
      title={budget ? categoryLabel(budget) : t.budgets.newBudget}
      subtitle={formatMonthLabel(month, language)}
      saving={saving}
      submitDisabled={!current}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={onSaved}
    >
      {!budget && (
        <CategoryPicker
          id="budget-category" value={categoryId}
          onChange={(chosenId) => void chooseCategory(chosenId)}
        />
      )}
      <div className="space-y-2">
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
          <AmountField
            id="budget-limit-iqd" label={t.budgets.limitIqd} value={limitIqd}
            onValueChange={setLimitIqd} error={saving.fieldErrors.limit_iqd?.[0]}
          />
          <AmountField
            id="budget-limit-usd" label={t.budgets.limitUsd} value={limitUsd}
            onValueChange={setLimitUsd} error={saving.fieldErrors.limit_usd?.[0]}
          />
        </div>
        <p className="text-sm text-muted">{t.budgets.clearLimitHint}</p>
      </div>
      <div>
        <p className="penny-label" aria-hidden="true">{t.budgets.scope}</p>
        <Segments
          label={t.budgets.scope}
          options={[
            { value: 'month', label: t.budgets.scopeMonth },
            { value: 'future', label: t.budgets.scopeFuture },
          ]}
          value={scope}
          onChange={setScope}
        />
      </div>
    </FormDialog>
  );
}
