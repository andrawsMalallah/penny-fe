import { recurringApi } from '../../api/endpoints';
import type { RecurringPlan } from '../../api/types';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate, getDeviceTimezone } from '../../utils/date';

interface SkipPaymentDialogProps {
  plan: RecurringPlan;
  scheduledDate: string;
  onClose: () => void;
  onSkipped: () => void | Promise<void>;
}

/** Skips one planned payment. The notice afterwards offers to make its date due again. */
export function SkipPaymentDialog({ plan, scheduledDate, onClose, onSkipped }: SkipPaymentDialogProps) {
  const { t, language, format } = useI18n();
  const { showNotice } = useNotice();
  const date = formatDisplayDate(scheduledDate, language);
  const occurrence = { scheduled_date: scheduledDate, timezone: getDeviceTimezone() };

  const undoSkip = async () => {
    // Skipping, and anything after it, raised the plan's version.
    const { version } = await recurringApi.get(plan.id);
    await recurringApi.undoSkip(plan.id, { ...occurrence, version });
  };

  return (
    <ConfirmAction
      title={t.recurring.skipConfirmTitle}
      body={format(t.recurring.skipConfirmBody, { date })}
      confirmLabel={t.recurring.skipOccurrence}
      action={async () => {
        await recurringApi.skipOccurrence(plan.id, { ...occurrence, version: plan.version });
        await onSkipped();
        showNotice(format(t.recurring.dateSkipped, { date }), undoSkip);
      }}
      onClose={onClose}
    />
  );
}
