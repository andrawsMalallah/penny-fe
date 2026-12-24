import { accountsApi } from '../../api/endpoints';
import type { Account } from '../../api/types';
import { ScrollingChoices } from '../../components/ui/ScrollingChoices';
import { useAllChoices, useSelectedChoice, type ChoiceList } from '../../components/ui/useAllChoices';
import { useI18n } from '../../i18n/useI18n';

interface AccountPickerProps {
  id: string;
  label: string;
  accounts: ChoiceList<Account>;
  value: string;
  onChange: (accountId: string) => void;
  excludedId?: number;
  /** A first choice besides the accounts: every account, or none of them. */
  emptyChoice?: 'all' | 'none';
  error?: string;
}

/** Accounts as pills to press, in one row that scrolls sideways. */
export function AccountPicker({
  id, label, accounts, value, onChange, excludedId, emptyChoice, error,
}: AccountPickerProps) {
  const { t } = useI18n();
  const { choices } = useSelectedChoice(accounts, value, accountsApi.getAccount);

  return (
    <ScrollingChoices
      id={id} label={label} list={accounts}
      choices={choices.filter((account) => account.id !== excludedId)}
      value={value} onChange={onChange} error={error}
      getLabel={(account) => account.name}
      emptyChoice={emptyChoice && { label: t.common[emptyChoice] }}
      whenNone={t.common.noData}
    />
  );
}

interface AccountFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (accountId: string) => void;
  error?: string;
  /** "all" is for filters, which also offer archived accounts. */
  emptyChoice: 'all' | 'none';
}

/** An optional account, for places that have not loaded the accounts themselves. */
export function AccountField({ label, emptyChoice, ...pickerProps }: AccountFieldProps) {
  const { t } = useI18n();
  const accounts = useAllChoices<Account>((page) =>
    accountsApi.listAccounts({ archived: emptyChoice === 'all' ? 'all' : 'false', page })
  );
  return (
    <AccountPicker
      {...pickerProps} label={label ?? t.common.account} accounts={accounts} emptyChoice={emptyChoice}
    />
  );
}
