import { useState } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { Account } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FieldShell, FormField } from '../../components/ui/FormField';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { withoutEmptyDecimals } from '../../utils/amountInput';
import { getDeviceTimezone, todayYMD } from '../../utils/date';
import { changedOpening } from '../../utils/moneyRecords';
import { useSaving } from '../../utils/useSaving';

interface AccountDialogProps {
  account: Account | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

/** Creates an account, or edits its name, group, opening money and savings targets. */
export function AccountDialog({ account, onClose, onSaved }: AccountDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const saving = useSaving();
  const [name, setName] = useState(account?.name ?? '');
  const [groupId, setGroupId] = useState(String(account?.group ?? ''));
  const [openingIqd, setOpeningIqd] = useState(withoutEmptyDecimals(account?.opening.iqd ?? ''));
  const [openingUsd, setOpeningUsd] = useState(withoutEmptyDecimals(account?.opening.usd ?? ''));
  const [openingDate, setOpeningDate] = useState(account?.opening.effective_date ?? todayYMD());
  const [targetIqd, setTargetIqd] = useState(withoutEmptyDecimals(account?.target_iqd ?? ''));
  const [targetUsd, setTargetUsd] = useState(withoutEmptyDecimals(account?.target_usd ?? ''));
  // Only the starting state; afterwards the user opens and closes this part.
  const [startsWithTargets] = useState(Boolean(targetIqd || targetUsd));
  const { fieldErrors } = saving;

  const submit = () => saving.save(async () => {
    const shared = {
      name: name.trim(),
      group: groupId ? Number(groupId) : null,
      target_iqd: targetIqd || null,
      target_usd: targetUsd || null,
      timezone: getDeviceTimezone(),
    };
    if (account) {
      await accountsApi.updateAccount(account.id, {
        ...shared,
        target_version: account.target_version,
        ...changedOpening(account.opening, { iqd: openingIqd, usd: openingUsd, date: openingDate }),
      });
    } else {
      await accountsApi.createAccount({
        ...shared,
        opening_iqd: openingIqd || '0.00',
        opening_usd: openingUsd || '0.00',
        opening_date: openingDate,
      });
    }
    await onSaved();
    onClose();
    showNotice(account ? t.notices.saved : t.notices.added.account);
  });

  return (
    <FormDialog
      title={account ? t.accounts.editAccount : t.accounts.newAccount}
      saving={saving}
      onSubmit={submit}
      onClose={onClose}
      onRefreshConflict={onSaved}
    >
      <FormField
        id="account-name" label={t.accounts.accountName} required maxLength={100}
        value={name} onValueChange={setName} error={fieldErrors.name?.[0]}
      />
      <FieldShell id="account-group" label={`${t.common.group} (${t.common.optional})`} error={fieldErrors.group?.[0]}>
        {(describedBy) => (
          <SearchableSelect
            id="account-group" label={t.common.group} value={groupId} onChange={setGroupId}
            loadPage={(page) => accountsApi.listGroups({ archived: 'false', page })}
            getById={accountsApi.getGroup} getLabel={(group) => group.name}
            emptyLabel={t.common.none} describedBy={describedBy}
          />
        )}
      </FieldShell>
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-5">
          <AmountField
            id="account-opening-iqd" label={t.accounts.openingIqd} placeholder="0"
            value={openingIqd} onValueChange={setOpeningIqd} error={fieldErrors.opening_iqd?.[0]}
          />
          <AmountField
            id="account-opening-usd" label={t.accounts.openingUsd} placeholder="0"
            value={openingUsd} onValueChange={setOpeningUsd} error={fieldErrors.opening_usd?.[0]}
          />
        </div>
        <p className="text-sm text-muted">
          {account ? t.accounts.openingCorrectionHint : t.accounts.openingHint}
        </p>
      </div>
      <FormField
        id="account-opening-date" label={t.accounts.openingDate} type="date" required dir="ltr"
        max={todayYMD()} className="tabular-nums" hint={t.accounts.openingDateHint}
        value={openingDate} onValueChange={setOpeningDate} error={fieldErrors.opening_date?.[0]}
      />
      <details open={startsWithTargets || undefined} className="penny-disclosure">
        <summary>{t.overview.targetProgress} ({t.common.optional})</summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-5 pt-3">
          <AmountField
            id="account-target-iqd" label="IQD" value={targetIqd} onValueChange={setTargetIqd}
            error={fieldErrors.target_iqd?.[0]}
          />
          <AmountField
            id="account-target-usd" label="USD" value={targetUsd} onValueChange={setTargetUsd}
            error={fieldErrors.target_usd?.[0]}
          />
        </div>
      </details>
    </FormDialog>
  );
}
