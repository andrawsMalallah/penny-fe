import { useState } from 'react';
import { accountsApi, recurringApi } from '../../api/endpoints';
import { createFormRequestId } from '../../api/formRequestId';
import type { Account, RecurringFrequency, RecurringPlan } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { CurrencySegments } from '../../components/ui/CurrencySegments';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { Segments } from '../../components/ui/Segments';
import { useAllChoices } from '../../components/ui/useAllChoices';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { withoutEmptyDecimals } from '../../utils/amountInput';
import { getDeviceTimezone, todayYMD } from '../../utils/date';
import type { CurrencyCode } from '../../utils/money';
import { useSaving } from '../../utils/useSaving';
import { AccountPicker } from '../accounts/AccountPicker';
import { CategoryPicker } from '../categories/CategoryPicker';

interface PlanDialogProps {
  /** The plan to edit, or null for a new one. */
  plan: RecurringPlan | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export function PlanDialog({ plan, onClose, onSaved }: PlanDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const { settings } = useAuth();
  const saving = useSaving();
  const { fieldErrors } = saving;
  // One ID for as long as this form is open, so saving again cannot create the plan twice.
  const [requestId] = useState(() => createFormRequestId());
  const accounts = useAllChoices<Account>((page) =>
    accountsApi.listAccounts({ archived: 'false', page })
  );

  const [kind, setKind] = useState<'expense' | 'income'>(plan?.kind ?? 'expense');
  const [name, setName] = useState(plan?.name ?? '');
  const [amount, setAmount] = useState(withoutEmptyDecimals(plan?.amount ?? ''));
  const [currency, setCurrency] = useState<CurrencyCode>(
    plan?.currency ?? (settings?.default_currency === 'USD' ? 'USD' : 'IQD')
  );
  const [categoryId, setCategoryId] = useState(String(plan?.category ?? ''));
  const [chosenAccount, setChosenAccount] = useState(
    String(plan?.account ?? settings?.default_account ?? '')
  );
  const [frequency, setFrequency] = useState<RecurringFrequency>(plan?.frequency ?? 'monthly');
  const [startDate, setStartDate] = useState(plan?.start_date ?? todayYMD());
  const [endDate, setEndDate] = useState(plan?.end_date ?? '');
  const [note, setNote] = useState(plan?.note ?? '');
  const [missing, setMissing] = useState<{ category?: boolean; account?: boolean }>({});
  const accountId = chosenAccount || String(accounts.rows[0]?.id ?? '');

  const submit = () => {
    const nowMissing = { category: kind === 'expense' && !categoryId, account: !accountId };
    setMissing(nowMissing);
    if (nowMissing.category || nowMissing.account) {
      document.getElementById(nowMissing.category ? 'plan-category' : 'plan-account')?.focus();
      return;
    }
    return saving.save(async () => {
      const payload = {
        name: name.trim(),
        kind,
        account: Number(accountId),
        category: kind === 'expense' ? Number(categoryId) : null,
        currency,
        amount,
        note: note.trim(),
        frequency,
        start_date: startDate,
        end_date: endDate || null,
        timezone: getDeviceTimezone(),
      };
      if (plan) await recurringApi.update(plan.id, { ...payload, version: plan.version });
      else await recurringApi.create(payload, await requestId.get());
      await onSaved();
      onClose();
      showNotice(plan ? t.notices.saved : t.notices.added.plan);
    });
  };

  return (
    <FormDialog
      title={plan ? t.recurring.editPlan : t.recurring.newPlan}
      saving={saving}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={plan ? onSaved : undefined}
    >
      <Segments
        label={t.activity.kind}
        options={[
          { value: 'expense', label: t.activity.kinds.expense },
          { value: 'income', label: t.activity.kinds.income },
        ]}
        value={kind}
        onChange={setKind}
      />
      <AmountField
        id="plan-amount" label={t.common.amount} required
        value={amount} onValueChange={setAmount} error={fieldErrors.amount?.[0]}
        beside={<CurrencySegments value={currency} onChange={setCurrency} />}
      />
      <FormField
        id="plan-name" label={t.recurring.planName} required maxLength={100}
        value={name} onValueChange={setName} error={fieldErrors.name?.[0]}
      />
      <div>
        <p className="penny-label" aria-hidden="true">{t.recurring.frequency}</p>
        <Segments
          label={t.recurring.frequency}
          options={(['weekly', 'monthly', 'yearly'] as const).map((option) => ({
            value: option, label: t.recurring[option],
          }))}
          value={frequency}
          onChange={setFrequency}
        />
      </div>
      {kind === 'expense' && (
        <CategoryPicker
          id="plan-category" value={categoryId} onChange={setCategoryId}
          error={
            fieldErrors.category?.[0]
            ?? (missing.category && !categoryId ? t.activity.categoryRequired : undefined)
          }
        />
      )}
      <AccountPicker
        id="plan-account" label={t.common.account} accounts={accounts}
        value={accountId} onChange={setChosenAccount}
        error={
          fieldErrors.account?.[0]
          ?? (missing.account && !accountId ? t.activity.accountRequired : undefined)
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-5">
        <FormField
          id="plan-start" label={t.recurring.startDate} type="date" dir="ltr" required
          value={startDate} onValueChange={setStartDate} error={fieldErrors.start_date?.[0]}
        />
        <FormField
          id="plan-end" label={`${t.recurring.endDate} (${t.common.optional})`} type="date" dir="ltr"
          min={startDate} value={endDate} onValueChange={setEndDate}
          error={fieldErrors.end_date?.[0]}
        />
      </div>
      <FormField
        id="plan-note" label={`${t.common.note} (${t.common.optional})`} maxLength={500}
        value={note} onValueChange={setNote} error={fieldErrors.note?.[0]}
      />
    </FormDialog>
  );
}
