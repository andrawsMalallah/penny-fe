import { FormField } from '../../components/ui/FormField';
import { useI18n } from '../../i18n/useI18n';

interface DebtDatesFieldsProps {
  idPrefix: string;
  startDate: string;
  dueDate: string;
  onStartDateChange: (date: string) => void;
  onDueDateChange: (date: string) => void;
  errors: Record<string, string[]>;
}

/** When a debt started and when it should be repaid. */
export function DebtDatesFields({
  idPrefix,
  startDate,
  dueDate,
  onStartDateChange,
  onDueDateChange,
  errors,
}: DebtDatesFieldsProps) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-5">
      <FormField
        id={`${idPrefix}-start-date`}
        label={t.debts.startDate}
        type="date"
        value={startDate}
        onValueChange={onStartDateChange}
        error={errors.date?.[0]}
        dir="ltr"
        className="tabular-nums"
        required
      />
      <FormField
        id={`${idPrefix}-due-date`}
        label={`${t.debts.dueDate} (${t.common.optional})`}
        type="date"
        value={dueDate}
        onValueChange={onDueDateChange}
        min={startDate}
        error={errors.due_date?.[0]}
        dir="ltr"
        className="tabular-nums"
      />
    </div>
  );
}
