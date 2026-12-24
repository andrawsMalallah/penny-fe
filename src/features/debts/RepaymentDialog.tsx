import { useState } from 'react';
import { accountsApi, debtsApi } from '../../api/endpoints';
import { createFormRequestId } from '../../api/formRequestId';
import type { Account, Debt, Repayment } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { useAllChoices } from '../../components/ui/useAllChoices';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { withoutEmptyDecimals } from '../../utils/amountInput';
import { getDeviceTimezone, todayYMD } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { useSaving } from '../../utils/useSaving';
import { AccountPicker } from '../accounts/AccountPicker';

interface RepaymentDialogProps {
  debt: Debt;
  /** The repayment to edit; without one, a new repayment of what remains. */
  repayment?: Repayment | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onRefreshConflict: () => void | Promise<void>;
}

export function RepaymentDialog({
  debt, repayment, onClose, onSaved, onRefreshConflict,
}: RepaymentDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const { settings } = useAuth();
  const accounts = useAllChoices<Account>((page) =>
    accountsApi.listAccounts({ archived: 'false', page })
  );
  const saving = useSaving();
  const [requestId] = useState(() => createFormRequestId());
  // An archived account cannot receive a new repayment, so it is not offered here.
  const debtAccount = debt.account_archived ? null : debt.account;
  const [chosenAccount, setChosenAccount] = useState(
    String(repayment?.account ?? debtAccount ?? settings?.default_account ?? '')
  );
  const [amount, setAmount] = useState(withoutEmptyDecimals(repayment?.amount ?? debt.remaining));
  const [date, setDate] = useState(repayment?.date ?? todayYMD());
  const [note, setNote] = useState(repayment?.note ?? '');
  const accountId = chosenAccount || String(accounts.rows[0]?.id ?? '');
  const { fieldErrors } = saving;

  const submit = () => {
    if (!accountId) {
      saving.setError(new Error(t.activity.accountRequired));
      return;
    }
    return saving.save(async () => {
      const payload = {
        account: Number(accountId), amount, date, note: note.trim(), timezone: getDeviceTimezone(),
      };
      if (repayment) {
        await debtsApi.updateRepayment(debt.id, repayment.id, { ...payload, version: repayment.version });
      } else {
        await debtsApi.createRepayment(debt.id, payload, await requestId.get());
      }
      await onSaved();
      onClose();
      showNotice(repayment ? t.notices.saved : t.notices.added.repayment);
    });
  };

  return (
    <FormDialog
      title={repayment ? t.debts.editRepayment : t.debts.addRepayment}
      subtitle={joinDetails([debt.person_name, t.debts.directions[debt.direction]])}
      saving={saving}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={onRefreshConflict}
    >
      <AmountField
        id="repayment-amount" label={`${t.common.amount} (${debt.currency})`} required
        value={amount} onValueChange={setAmount} error={fieldErrors.amount?.[0]}
      />
      <AccountPicker
        id="repayment-account" label={t.common.account} accounts={accounts}
        value={accountId} onChange={setChosenAccount} error={fieldErrors.account?.[0]}
      />
      <FormField
        id="repayment-date" label={t.debts.repaymentDate} type="date" dir="ltr" required
        className="tabular-nums"
        value={date} onValueChange={setDate} error={fieldErrors.date?.[0]}
      />
      <FormField
        id="repayment-note" label={`${t.common.note} (${t.common.optional})`} maxLength={500}
        value={note} onValueChange={setNote} error={fieldErrors.note?.[0]}
      />
    </FormDialog>
  );
}
