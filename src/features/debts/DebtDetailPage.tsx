import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { debtsApi } from '../../api/endpoints';
import type { Repayment } from '../../api/types';
import { ArchivedLock } from '../../components/ui/ArchivedLock';
import { BalanceChangeList } from '../../components/ui/BalanceChangeList';
import { Button } from '../../components/ui/Button';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { Figure } from '../../components/ui/Figure';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { Meter } from '../../components/ui/Meter';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { Section } from '../../components/ui/Section';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { computePercentRatio, formatMoney } from '../../utils/money';
import { changesFromDeleting, isLockedRecord } from '../../utils/moneyRecords';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { DueDateLabel } from './DueDateLabel';
import { RepaymentDialog } from './RepaymentDialog';

interface DebtDetailPageProps {
  debtId: number;
  onBack: () => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function DebtDetailPage({ debtId, onBack, refreshTrigger }: DebtDetailPageProps) {
  const { t, language, format } = useI18n();
  const { showNotice } = useNotice();
  // A new repayment is edited as null; undefined means that the dialog is closed.
  const [editedRepayment, setEditedRepayment] = useState<Repayment | null | undefined>();
  const [repaymentToDelete, setRepaymentToDelete] = useState<Repayment | null>(null);

  const detail = useLoaded(async () => {
    const [loadedDebt, repayments] = await Promise.all([
      debtsApi.get(debtId),
      loadAllPages((page) => debtsApi.listRepayments(debtId, page)),
    ]);
    return { debt: loadedDebt, repayments };
  }, `${debtId}/${refreshTrigger}`);
  const debt = detail.data?.debt;

  return (
    <>
      <PageHeader
        title={debt?.person_name ?? t.debts.title}
        onBack={onBack}
        actions={
          debt?.status === 'open' && (
            <Button onClick={() => setEditedRepayment(null)}>{t.debts.addRepayment}</Button>
          )
        }
      />

      <LoadedContent source={detail}>
        {({ debt: shown, repayments }) => {
          const repaidPercent = computePercentRatio(shown.total_repaid, shown.amount);
          return (
            <div className="space-y-4 max-w-3xl">
              <section aria-label={t.debts.remaining}>
                <p className="text-sm text-muted">
                  {t.debts.directions[shown.direction]} ·{' '}
                  {shown.status === 'settled' ? t.debts.statusSettled : t.debts.remaining}
                </p>
                <p className="penny-balance">
                  <CurrencyAmount amount={shown.remaining} currency={shown.currency} />
                </p>
                <div className="mt-3"><Meter percent={repaidPercent} label={t.debts.totalRepaid} /></div>
                <dl className="penny-figures mt-4">
                  <Figure label={t.debts.originalAmount}>
                    <CurrencyAmount amount={shown.amount} currency={shown.currency} />
                  </Figure>
                  <Figure label={t.debts.totalRepaid}>
                    <CurrencyAmount amount={shown.total_repaid} currency={shown.currency} />
                  </Figure>
                  <Figure label={t.debts.startDate}>{formatDisplayDate(shown.date, language)}</Figure>
                  {shown.due_date && (
                    <Figure label={t.debts.dueDate}>
                      {shown.status === 'open'
                        ? <DueDateLabel dueDate={shown.due_date} />
                        : formatDisplayDate(shown.due_date, language)}
                    </Figure>
                  )}
                  {shown.account_name && <Figure label={t.common.account}>{shown.account_name}</Figure>}
                  {shown.note && <Figure label={t.common.note}>{shown.note}</Figure>}
                </dl>
                {isLockedRecord(shown) && <p className="mt-3"><ArchivedLock /></p>}
              </section>

              <Section title={t.debts.repaymentsTitle}>
                {repayments.length === 0 ? (
                  <EmptyState title={t.debts.noRepayments} />
                ) : (
                  <ul className="penny-rows">
                    {repayments.map((repayment) => {
                      const date = formatDisplayDate(repayment.date, language);
                      const isLocked = isLockedRecord(repayment) || isLockedRecord(shown);
                      return (
                        <ListRow
                          key={repayment.id}
                          title={date}
                          detail={joinDetails([repayment.account_name, repayment.note])}
                          end={<CurrencyAmount amount={repayment.amount} currency={shown.currency} />}
                          actions={
                            !isLocked && (
                              <RowActions
                                name={date}
                                actions={[
                                  {
                                    label: t.common.edit, icon: Pencil,
                                    onSelect: () => setEditedRepayment(repayment),
                                  },
                                  {
                                    label: t.common.delete, icon: Trash2,
                                    onSelect: () => setRepaymentToDelete(repayment),
                                  },
                                ]}
                              />
                            )
                          }
                        >
                          {isLocked && <ArchivedLock />}
                        </ListRow>
                      );
                    })}
                  </ul>
                )}
              </Section>
            </div>
          );
        }}
      </LoadedContent>

      {debt && editedRepayment !== undefined && (
        <RepaymentDialog
          debt={debt}
          repayment={editedRepayment}
          onClose={() => setEditedRepayment(undefined)}
          onSaved={detail.reload}
          onRefreshConflict={detail.reload}
        />
      )}

      {debt && repaymentToDelete && (
        <ConfirmAction
          title={t.debts.deleteRepaymentTitle}
          body={format(t.debts.deleteRepaymentBody, {
            amount: formatMoney(repaymentToDelete.amount, debt.currency, language),
          })}
          confirmLabel={t.common.delete}
          destructive
          action={async () => {
            await debtsApi.deleteRepayment(debt.id, repaymentToDelete.id, repaymentToDelete.version);
            await detail.reload();
            showNotice(t.debts.repaymentDeleted, () =>
              debtsApi.undoDeleteRepayment(debt.id, repaymentToDelete.id, repaymentToDelete.version));
          }}
          onClose={() => setRepaymentToDelete(null)}
        >
          <BalanceChangeList
            changes={changesFromDeleting({
              kind: debt.direction === 'owed_to_me' ? 'debt_in' : 'debt_out',
              account: repaymentToDelete.account,
              account_name: repaymentToDelete.account_name,
              currency: debt.currency,
              amount: repaymentToDelete.amount,
            })}
          />
        </ConfirmAction>
      )}

    </>
  );
}
