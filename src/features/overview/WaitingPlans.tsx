import type { WaitingPlan } from '../../api/types';
import { useI18n } from '../../i18n/useI18n';
import { DueDateLabel } from '../debts/DueDateLabel';
import { ReminderCard } from './ReminderCard';

interface WaitingPlansProps {
  plans: WaitingPlan[];
  onOpenPlan: (planId: number) => void;
}

/** Recurring plans with a date to confirm or skip, longest waiting first. */
export function WaitingPlans({ plans, onOpenPlan }: WaitingPlansProps) {
  const { t } = useI18n();
  return (
    <ul className="penny-rows">
      {plans.map((plan) => (
        <ReminderCard
          key={plan.id}
          name={plan.name}
          detail={t.activity.kinds[plan.kind]}
          dateLabel={<DueDateLabel dueDate={plan.waiting_since} />}
          amount={plan.amount}
          currency={plan.currency}
          onOpen={() => onOpenPlan(plan.id)}
        />
      ))}
    </ul>
  );
}
