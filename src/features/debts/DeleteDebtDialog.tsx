import { debtsApi } from '../../api/endpoints';
import type { Debt } from '../../api/types';
import { BalanceChangeList } from '../../components/ui/BalanceChangeList';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { isPositiveDecimal } from '../../utils/money';
import { changesFromDeleting } from '../../utils/moneyRecords';

interface DeleteDebtDialogProps {
  debt: Debt;
  onClose: () => void;
  onDeleted: () => void | Promise<void>;
}

/** Deletes a debt, or says that its repayments have to go first. */
export function DeleteDebtDialog({ debt, onClose, onDeleted }: DeleteDebtDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  if (isPositiveDecimal(debt.total_repaid)) {
    return (
      <ConfirmDialog
        open
        onClose={onClose}
        title={t.debts.debtLockedTitle}
        body={t.debts.debtLockedBody}
      />
    );
  }
  return (
    <ConfirmAction
      title={t.debts.deleteDebtTitle}
      body={t.debts.deleteDebtBody}
      confirmLabel={t.common.delete}
      destructive
      action={async () => {
        await debtsApi.delete(debt.id, debt.version);
        await onDeleted();
        showNotice(t.debts.debtDeleted, () => debtsApi.undoDelete(debt.id, debt.version));
      }}
      onClose={onClose}
    >
      {debt.origin === 'movement' && debt.account && (
        <BalanceChangeList
          changes={changesFromDeleting({
            // Lending takes money out of the account; borrowing brings it in.
            kind: debt.direction === 'owed_to_me' ? 'debt_out' : 'debt_in',
            account: debt.account,
            account_name: debt.account_name ?? '',
            currency: debt.currency,
            amount: debt.amount,
          })}
        />
      )}
    </ConfirmAction>
  );
}
