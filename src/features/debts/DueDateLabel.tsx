import { useI18n } from '../../i18n/useI18n';
import { daysUntil, formatDisplayDate, formatRelativeDays, todayYMD } from '../../utils/date';
import { DUE_SOON_DAYS } from './dueSoon';

/** An unsettled debt's due date in words, so late and near ones do not depend on color alone. */
export function DueDateLabel({ dueDate }: { dueDate: string }) {
  const { t, language, format } = useI18n();
  const days = daysUntil(dueDate, todayYMD());
  const wording = days < 0 ? t.debts.overdueOn : t.debts.dueOn;
  let tone = 'text-muted';
  if (days < 0) tone = 'text-danger';
  else if (days <= DUE_SOON_DAYS) tone = 'text-warn';
  return (
    <span className={`text-sm font-medium ${tone}`}>
      {format(wording, {
        date: formatDisplayDate(dueDate, language),
        when: formatRelativeDays(days, language),
      })}
    </span>
  );
}
