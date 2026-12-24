import type { Debt } from '../../api/types';
import { useI18n } from '../../i18n/useI18n';
import { DueDateLabel } from '../debts/DueDateLabel';
import { ReminderCard } from './ReminderCard';

interface DueDebtsProps {
  debts: Debt[];
  onOpenDebt: (debtId: number) => void;
}

/** Debts that are late or due soon, closest first. */
export function DueDebts({ debts, onOpenDebt }: DueDebtsProps) {
  const { t } = useI18n();
  return (
    <ul className="penny-rows">
      {debts.map((debt) => (
        <ReminderCard
          key={debt.id}
          name={debt.person_name}
          detail={t.debts.directions[debt.direction]}
          dateLabel={debt.due_date && <DueDateLabel dueDate={debt.due_date} />}
          amount={debt.remaining}
          currency={debt.currency}
          onOpen={() => onOpenDebt(debt.id)}
        />
      ))}
    </ul>
  );
}
