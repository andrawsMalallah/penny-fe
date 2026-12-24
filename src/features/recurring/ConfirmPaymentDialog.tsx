import { recurringApi } from '../../api/endpoints';
import type { RecurringPlan } from '../../api/types';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate, getDeviceTimezone } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { TransactionModal } from '../activity/TransactionModal';

interface ConfirmPaymentDialogProps {
  plan: RecurringPlan;
  scheduledDate: string;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

/** One planned payment, filled in for review. Nothing is recorded until it is saved. */
export function ConfirmPaymentDialog({ plan, scheduledDate, onClose, onSaved }: ConfirmPaymentDialogProps) {
  const { t, language } = useI18n();
  return (
    <TransactionModal
      open
      onClose={onClose}
      prefill={{
        kind: plan.kind,
        account: plan.account,
        category: plan.category,
        currency: plan.currency,
        amount: plan.amount,
        date: scheduledDate,
        note: plan.note,
      }}
      customTitle={plan.name}
      customSubtitle={joinDetails([t.activity.kinds[plan.kind], formatDisplayDate(scheduledDate, language)])}
      savedNotice={t.notices.paymentConfirmed}
      customSubmit={async (entry) => {
        await recurringApi.confirmOccurrence(plan.id, {
          version: plan.version,
          scheduled_date: scheduledDate,
          timezone: getDeviceTimezone(),
          transaction: entry,
        });
      }}
      onSaved={onSaved}
      onRefreshConflict={onSaved}
    />
  );
}
