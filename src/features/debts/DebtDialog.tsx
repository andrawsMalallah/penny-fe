import { useState } from 'react';
import { accountsApi, debtsApi } from '../../api/endpoints';
import { createFormRequestId } from '../../api/formRequestId';
import type { Account, Debt, DebtDirection, DebtOrigin, DebtPerson } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { CurrencySegments } from '../../components/ui/CurrencySegments';
import { FormDialog } from '../../components/ui/FormDialog';
import { FieldShell, FormField } from '../../components/ui/FormField';
import { ChoiceMenu } from '../../components/ui/SearchableSelect';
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
import { DebtDatesFields } from './DebtDatesFields';

interface DebtDialogProps {
  /** The debt to edit, or null for a new one. Its direction, origin and currency stay fixed. */
  debt: Debt | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export function DebtDialog({ debt, onClose, onSaved }: DebtDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const { settings } = useAuth();
  const saving = useSaving();
  const { fieldErrors } = saving;
  // One ID for as long as this form is open, so saving again cannot record the debt twice.
  const [requestId] = useState(() => createFormRequestId());
  const people = useAllChoices<Pick<DebtPerson, 'id' | 'name'>>((page) =>
    accountsApi.listDebtPeople({ archived: 'all', page })
  );
  const accounts = useAllChoices<Account>((page) =>
    accountsApi.listAccounts({ archived: 'false', page })
  );

  const [direction, setDirection] = useState<DebtDirection>(debt?.direction ?? 'owed_to_me');
  const [origin, setOrigin] = useState<DebtOrigin>(debt?.origin ?? 'movement');
  const [amount, setAmount] = useState(withoutEmptyDecimals(debt?.amount ?? ''));
  const [currency, setCurrency] = useState<CurrencyCode>(
    debt?.currency ?? (settings?.default_currency === 'USD' ? 'USD' : 'IQD')
  );
  const [chosenPersonMode, setChosenPersonMode] = useState<'existing' | 'new' | null>(null);
  const [personId, setPersonId] = useState(String(debt?.person ?? ''));
  const [personName, setPersonName] = useState('');
  const [chosenAccount, setChosenAccount] = useState(
    String(debt ? debt.account ?? '' : settings?.default_account ?? '')
  );
  const [startDate, setStartDate] = useState(debt?.date ?? todayYMD());
  const [dueDate, setDueDate] = useState(debt?.due_date ?? '');
  const [note, setNote] = useState(debt?.note ?? '');

  const hasNoPeople = !people.loading && !people.failed && people.rows.length === 0;
  const personMode = debt ? 'existing' : chosenPersonMode ?? (hasNoPeople ? 'new' : 'existing');
  const accountId = chosenAccount || String(accounts.rows[0]?.id ?? '');
  const [missing, setMissing] = useState<{ person?: boolean; account?: boolean }>({});

  const submit = () => {
    const nowMissing = {
      person: personMode === 'existing' && !personId,
      account: origin === 'movement' && !accountId,
    };
    setMissing(nowMissing);
    if (nowMissing.person || nowMissing.account) {
      document.getElementById(nowMissing.person ? 'debt-person' : 'debt-account')?.focus();
      return;
    }
    return saving.save(async () => {
      const payload = {
        direction,
        origin,
        account: origin === 'movement' ? Number(accountId) : null,
        currency,
        amount,
        date: startDate,
        due_date: dueDate || null,
        note: note.trim(),
        timezone: getDeviceTimezone(),
        ...(personMode === 'existing'
          ? { person: Number(personId) }
          : { person_name: personName.trim() }),
      };
      if (debt) await debtsApi.update(debt.id, { ...payload, version: debt.version });
      else await debtsApi.create(payload, await requestId.get());
      await onSaved();
      onClose();
      showNotice(debt ? t.notices.saved : t.notices.added.debt);
    });
  };

  const personError =
    fieldErrors.person?.[0] ?? fieldErrors.person_name?.[0]
    ?? (missing.person ? t.debts.personRequired : undefined);

  return (
    <FormDialog
      title={debt ? t.debts.editDebt : t.debts.newDebt}
      subtitle={debt ? t.debts.directions[debt.direction] : undefined}
      saving={saving}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={debt ? onSaved : undefined}
    >
      {!debt && (
        <Segments
          label={t.debts.direction}
          options={[
            { value: 'owed_to_me', label: t.debts.directions.owed_to_me },
            { value: 'i_owe', label: t.debts.directions.i_owe },
          ]}
          value={direction}
          onChange={setDirection}
        />
      )}

      <AmountField
        id="debt-amount" label={debt ? `${t.common.amount} (${debt.currency})` : t.common.amount} required
        value={amount} onValueChange={setAmount} error={fieldErrors.amount?.[0]}
        beside={!debt && <CurrencySegments value={currency} onChange={setCurrency} />}
      />

      <div className="space-y-2.5">
        {!debt && !hasNoPeople && (
          <Segments
            label={t.debts.person}
            options={[
              { value: 'existing', label: t.debts.existingPerson },
              { value: 'new', label: t.debts.newPerson },
            ]}
            value={personMode}
            onChange={setChosenPersonMode}
          />
        )}
        {personMode === 'existing' ? (
          <FieldShell id="debt-person" label={t.debts.person} error={personError}>
            {(describedBy) => (
              <ChoiceMenu
                id="debt-person" label={t.debts.person} required list={people}
                value={personId} onChange={setPersonId}
                getById={async (id) =>
                  // A settled debt can belong to someone deleted from the list since then.
                  id === debt?.person
                    ? { id: debt.person, name: debt.person_name }
                    : accountsApi.getDebtPerson(id)
                }
                getLabel={(person) => person.name}
                invalid={Boolean(personError)} describedBy={describedBy}
              />
            )}
          </FieldShell>
        ) : (
          <FormField
            id="debt-person" label={t.debts.personName} required maxLength={100}
            value={personName} onValueChange={setPersonName} error={personError}
          />
        )}
      </div>

      {!debt && (
        <div>
          <p className="penny-label" aria-hidden="true">{t.debts.origin}</p>
          <Segments
            label={t.debts.origin}
            options={[
              { value: 'movement', label: t.debts.originMovement },
              { value: 'existing', label: t.debts.originExisting },
            ]}
            value={origin}
            onChange={setOrigin}
          />
        </div>
      )}

      {origin === 'movement' && (
        <AccountPicker
          id="debt-account" label={t.common.account} accounts={accounts}
          value={accountId} onChange={setChosenAccount}
          error={fieldErrors.account?.[0] ?? (missing.account ? t.activity.accountRequired : undefined)}
        />
      )}

      <DebtDatesFields
        idPrefix="debt" startDate={startDate} dueDate={dueDate}
        onStartDateChange={setStartDate} onDueDateChange={setDueDate} errors={fieldErrors}
      />
      <FormField
        id="debt-note" label={`${t.common.note} (${t.common.optional})`} maxLength={500}
        value={note} onValueChange={setNote} error={fieldErrors.note?.[0]}
      />
    </FormDialog>
  );
}
