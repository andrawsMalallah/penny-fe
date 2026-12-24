import { useState } from 'react';
import { accountsApi, transactionsApi, type TransactionInputPayload } from '../../api/endpoints';
import { createFormRequestId } from '../../api/formRequestId';
import type { Account, Transaction } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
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
import { computeExchangeReceived, type CurrencyCode } from '../../utils/money';
import { buildHashRoute } from '../../utils/router';
import { useSaving } from '../../utils/useSaving';
import { AccountPicker } from '../accounts/AccountPicker';
import { CategoryPicker } from '../categories/CategoryPicker';

type EditableKind = TransactionInputPayload['kind'];
const EDITABLE_KINDS: EditableKind[] = ['expense', 'income', 'transfer', 'exchange'];

interface EntryFormProps {
  onClose: () => void;
  editingTransaction?: Transaction | null;
  /** Starting values for an entry made from something else; its kind stays fixed. */
  prefill?: {
    kind: EditableKind;
    account?: number;
    category?: number | null;
    currency?: CurrencyCode;
    amount?: string;
    date?: string;
    note?: string;
  };
  customSubmit?: (payload: TransactionInputPayload) => Promise<void>;
  customTitle?: string;
  customSubtitle?: string;
  /** What the notice says afterwards, when it is more than an added or changed entry. */
  savedNotice?: string;
  onSaved: () => void | Promise<void>;
  onRefreshConflict?: () => void | Promise<void>;
}

/** Records or edits income, an expense, a transfer or an exchange. */
export function TransactionModal({ open, ...formProps }: EntryFormProps & { open: boolean }) {
  // Mounting on opening fills the fields once, so a page refreshing behind cannot undo typing.
  return open ? <EntryForm {...formProps} /> : null;
}

function EntryForm({
  onClose, editingTransaction, prefill, customSubmit, customTitle, customSubtitle, savedNotice,
  onSaved, onRefreshConflict,
}: EntryFormProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const { settings } = useAuth();
  const accounts = useAllChoices<Account>((page) =>
    accountsApi.listAccounts({ archived: 'false', page })
  );
  const saving = useSaving();
  // One ID for as long as this form is open, so saving again cannot record money twice.
  const [requestId] = useState(() => createFormRequestId());
  const [categoryMissing, setCategoryMissing] = useState(false);
  const [accountMissing, setAccountMissing] = useState(false);

  const start = editingTransaction ?? prefill;
  const [kind, setKind] = useState<EditableKind>((start?.kind as EditableKind) ?? 'expense');
  const [amount, setAmount] = useState(withoutEmptyDecimals(start?.amount ?? ''));
  const [currency, setCurrency] = useState<CurrencyCode>(
    start?.currency ?? (settings?.default_currency === 'USD' ? 'USD' : 'IQD')
  );
  const [chosenAccount, setChosenAccount] = useState(
    String(start?.account ?? settings?.default_account ?? '')
  );
  const [chosenDestination, setChosenDestination] = useState(
    String(editingTransaction?.destination ?? '')
  );
  const [categoryId, setCategoryId] = useState(String(start?.category ?? ''));
  const [exchangeRate, setExchangeRate] = useState(
    withoutEmptyDecimals((editingTransaction ?? settings)?.exchange_rate ?? '')
  );
  const [date, setDate] = useState(start?.date ?? todayYMD());
  const [note, setNote] = useState(start?.note ?? '');

  const accountId = chosenAccount || String(accounts.rows[0]?.id ?? '');
  // With two accounts there is only one place a transfer can go.
  const otherAccounts = accounts.rows.filter((account) => String(account.id) !== accountId);
  const destinationId =
    chosenDestination || (otherAccounts.length === 1 ? String(otherAccounts[0].id) : '');
  const received = kind === 'exchange' ? computeExchangeReceived(amount, currency, exchangeRate) : null;
  const receivedCurrency: CurrencyCode = currency === 'IQD' ? 'USD' : 'IQD';
  const hasNoAccounts = !accounts.loading && !accounts.failed && accounts.rows.length === 0 && !accountId;
  const { fieldErrors } = saving;

  const submit = () => {
    const missesCategory = kind === 'expense' && !categoryId;
    const missesAccount = !accountId || (kind === 'transfer' && !destinationId);
    setCategoryMissing(missesCategory);
    setAccountMissing(missesAccount);
    if (missesCategory || missesAccount) {
      const firstMissing = missesCategory ? 'entry-category' : accountId ? 'entry-destination' : 'entry-account';
      const field = document.getElementById(firstMissing);
      field?.scrollIntoView({ block: 'center' });
      field?.focus();
      return;
    }
    return saving.save(async () => {
      const payload: TransactionInputPayload = {
        account: Number(accountId),
        destination: kind === 'transfer' ? Number(destinationId) : null,
        category: kind === 'expense' ? Number(categoryId) : null,
        kind,
        currency,
        amount,
        exchange_rate: kind === 'exchange' ? exchangeRate || null : null,
        received_amount: received,
        date,
        note: note.trim(),
        timezone: getDeviceTimezone(),
      };
      if (customSubmit) await customSubmit(payload);
      else if (editingTransaction) {
        await transactionsApi.update(editingTransaction.id, {
          ...payload,
          version: editingTransaction.version,
        });
      } else await transactionsApi.create(payload, await requestId.get());
      await onSaved();
      onClose();
      showNotice(savedNotice ?? (editingTransaction ? t.notices.saved : t.notices.added[kind]));
    });
  };

  return (
    <FormDialog
      title={customTitle ?? (editingTransaction ? t.activity.editTransaction : t.nav.newEntry)}
      subtitle={customSubtitle ?? (editingTransaction ? t.activity.kinds[kind] : undefined)}
      saving={saving}
      submitDisabled={hasNoAccounts || (kind === 'exchange' && !received)}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={onRefreshConflict}
    >
      {!start && (
        <Segments
          label={t.activity.kind}
          options={EDITABLE_KINDS.map((option) => ({ value: option, label: t.activity.kinds[option] }))}
          value={kind}
          onChange={setKind}
        />
      )}

      <AmountField
        id="entry-amount" label={t.common.amount} required
        value={amount} onValueChange={setAmount} error={fieldErrors.amount?.[0]}
        beside={<CurrencySegments value={currency} onChange={setCurrency} />}
      />

      {kind === 'exchange' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 items-start">
          <AmountField
            id="entry-rate" label={t.activity.exchangeRate} maxDecimals={6} required
            hint={t.activity.exchangeRateHint}
            value={exchangeRate} onValueChange={setExchangeRate}
            error={fieldErrors.exchange_rate?.[0] ?? fieldErrors.received_amount?.[0]}
          />
          <div aria-live="polite">
            <p className="penny-label">{t.activity.receivedAmount}</p>
            <p className="min-h-[48px] flex items-center text-xl font-bold">
              {received ? <CurrencyAmount amount={received} currency={receivedCurrency} /> : '—'}
            </p>
          </div>
        </div>
      )}

      {kind === 'expense' && (
        <CategoryPicker
          id="entry-category" value={categoryId}
          onChange={(value) => { setCategoryId(value); setCategoryMissing(false); }}
          error={categoryMissing ? t.activity.categoryRequired : fieldErrors.category?.[0]}
        />
      )}

      {hasNoAccounts ? (
        <p className="text-sm">
          {t.overview.noAccountsYet}{' '}
          <a href={buildHashRoute({ name: 'accounts' })} onClick={onClose} className="penny-link">
            {t.overview.createFirstAccount}
          </a>
        </p>
      ) : (
        <AccountPicker
          id="entry-account" accounts={accounts} value={accountId}
          label={kind === 'transfer' ? t.activity.sourceAccount : t.common.account}
          onChange={(value) => {
            setChosenAccount(value);
            if (value === destinationId) setChosenDestination('');
          }}
          error={accountMissing && !accountId ? t.activity.accountRequired : fieldErrors.account?.[0]}
        />
      )}

      {kind === 'transfer' && !hasNoAccounts && (
        <AccountPicker
          id="entry-destination" accounts={accounts} value={destinationId}
          label={t.activity.destinationAccount} excludedId={Number(accountId)}
          onChange={setChosenDestination}
          error={
            accountMissing && !destinationId
              ? t.activity.accountRequired
              : fieldErrors.destination?.[0]
          }
        />
      )}

      <FormField
        id="entry-date" label={t.common.date} type="date" dir="ltr" required className="tabular-nums"
        value={date} onValueChange={setDate} error={fieldErrors.date?.[0]}
      />

      <FormField
        id="entry-note" label={`${t.common.note} (${t.common.optional})`} maxLength={500}
        value={note} onValueChange={setNote} error={fieldErrors.note?.[0]}
      />
    </FormDialog>
  );
}
