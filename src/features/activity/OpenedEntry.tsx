import { useState } from 'react';
import { transactionsApi } from '../../api/endpoints';
import type { Transaction } from '../../api/types';
import { ArchivedLock } from '../../components/ui/ArchivedLock';
import { BalanceChangeList } from '../../components/ui/BalanceChangeList';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { groupedAmount, withoutEmptyDecimals } from '../../utils/amountInput';
import { formatDisplayDate } from '../../utils/date';
import { formatMoney } from '../../utils/money';
import { changesFromDeleting, isLockedRecord } from '../../utils/moneyRecords';
import { EntryAmount, useEntryTitle } from './EntryRow';
import { TransactionModal } from './TransactionModal';

interface OpenedEntryProps {
  entry: Transaction | null;
  onClose: () => void;
  onOpenDebt: (debtId: number) => void;
  /** Loads the page again after an edit or a deletion. */
  onChanged: () => void | Promise<void>;
}

/** One entry with everything that can be done to it. */
export function OpenedEntry({ entry, onClose, onOpenDebt, onChanged }: OpenedEntryProps) {
  const { t, language, format } = useI18n();
  const { showNotice } = useNotice();
  const titleOf = useEntryTitle();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isDebtMoney = entry?.kind === 'debt_in' || entry?.kind === 'debt_out';
  const canChange = entry && !isDebtMoney && !isLockedRecord(entry);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await transactionsApi.delete(deleting.id, deleting.version);
      setDeleting(null);
      await onChanged();
      showNotice(t.activity.deleted[deleting.kind], () =>
        transactionsApi.undoDelete(deleting.id, deleting.version));
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const details: Array<[string, string]> = entry
    ? [
        [t.activity.kind, t.activity.kinds[entry.kind]],
        [entry.destination_name ? t.activity.sourceAccount : t.common.account, entry.account_name],
        ...(entry.destination_name
          ? [[t.activity.destinationAccount, entry.destination_name] as [string, string]]
          : []),
        [t.common.date, formatDisplayDate(entry.date, language)],
        ...(entry.exchange_rate
          ? [[t.activity.exchangeRate, groupedAmount(withoutEmptyDecimals(entry.exchange_rate))] as [string, string]]
          : []),
        ...(entry.note ? [[t.common.note, entry.note] as [string, string]] : []),
      ]
    : [];

  return (
    <>
      <Modal
        open={Boolean(entry)}
        onClose={onClose}
        title={entry ? titleOf(entry) : ''}
        size="sm"
        footer={
          canChange ? (
            <>
              <Button onClick={() => { setEditing(entry); onClose(); }}>{t.common.edit}</Button>
              <Button
                variant="danger"
                onClick={() => { setDeleteError(null); setDeleting(entry); onClose(); }}
              >
                {t.common.delete}
              </Button>
            </>
          ) : isDebtMoney && entry?.debt ? (
            <Button onClick={() => { onClose(); onOpenDebt(entry.debt!); }}>{t.activity.openDebt}</Button>
          ) : undefined
        }
      >
        {entry && (
          <>
            <div className="text-3xl font-bold tracking-tight"><EntryAmount entry={entry} /></div>
            <dl className="penny-rows border-t border-line">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted shrink-0">{label}</dt>
                  <dd className="font-semibold text-end min-w-0 break-words" dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
            {isLockedRecord(entry) && <ArchivedLock />}
          </>
        )}
      </Modal>

      <TransactionModal
        open={Boolean(editing)}
        editingTransaction={editing}
        onClose={() => setEditing(null)}
        onSaved={onChanged}
        onRefreshConflict={onChanged}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={t.activity.deleteConfirmTitle}
        body={
          deleting
            ? format(t.activity.deleteConfirmBody, {
                kind: t.activity.kinds[deleting.kind],
                amount: formatMoney(deleting.amount, deleting.currency, language),
              })
            : ''
        }
        confirmLabel={t.common.delete}
        destructive
        busy={busy}
        error={deleteError}
      >
        {deleting && <BalanceChangeList changes={changesFromDeleting(deleting)} />}
      </ConfirmDialog>
    </>
  );
}
