import { useEffect, useRef, useState } from 'react';
import { recurringApi } from '../../api/endpoints';
import type { RecurringPlan } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { LoadOnScroll } from '../../components/ui/LoadOnScroll';
import { Modal } from '../../components/ui/Modal';
import { LoadingRows } from '../../components/ui/PageHeader';
import { useI18n } from '../../i18n/useI18n';
import {
  daysUntil, formatDisplayDate, formatRelativeDays, getDeviceTimezone, todayYMD,
} from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { formatMoney } from '../../utils/money';
import { useSaving } from '../../utils/useSaving';
import { ConfirmPaymentDialog } from './ConfirmPaymentDialog';
import { SkipPaymentDialog } from './SkipPayment';

interface WaitingDatesDialogProps {
  plan: RecurringPlan;
  onClose: () => void;
  /** A date was confirmed or skipped. */
  onChanged: () => void | Promise<void>;
  /** Changes when a skipped date is due again, so the dates load again. */
  refreshTrigger: number;
}

/** Every date of one plan that still needs an answer, oldest first. */
export function WaitingDatesDialog({
  plan: openedPlan, onClose, onChanged, refreshTrigger,
}: WaitingDatesDialogProps) {
  const { t, language } = useI18n();
  const [plan, setPlan] = useState(openedPlan);
  const [dates, setDates] = useState<string[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [toConfirm, setToConfirm] = useState<string | null>(null);
  const [toSkip, setToSkip] = useState<string | null>(null);
  const loading = useSaving();

  const loadDates = () => loading.save(async () => {
    // The plan's version changes with every answer, and the next answer needs the new one.
    const [current, waiting] = await Promise.all([
      recurringApi.get(openedPlan.id),
      recurringApi.listPending(openedPlan.id, { timezone: getDeviceTimezone() }),
    ]);
    setPlan(current);
    setDates(waiting.dates);
    setNextCursor(waiting.next_cursor);
  });
  const loadDatesRef = useRef(loadDates);
  loadDatesRef.current = loadDates;
  useEffect(() => { void loadDatesRef.current(); }, [refreshTrigger]);

  const loadMore = (after: string) => loading.save(async () => {
    const waiting = await recurringApi.listPending(plan.id, { timezone: getDeviceTimezone(), after });
    setDates((shown) => [...(shown ?? []), ...waiting.dates]);
    setNextCursor(waiting.next_cursor);
  });

  const reloadAll = async () => {
    await Promise.all([loadDates(), onChanged()]);
  };

  return (
    <>
      <Modal
        // Only one dialog at a time may hold the keyboard focus.
        open={!toConfirm && !toSkip}
        onClose={onClose}
        title={plan.name}
        // What every date below records unless it is changed first.
        subtitle={joinDetails([
          formatMoney(plan.amount, plan.currency, language),
          t.activity.kinds[plan.kind],
          plan.account_name,
        ])}
        size="sm"
        showsNotice
      >
        <ErrorAlert error={loading.error} onRetry={() => void loadDates()} />
        {dates === null ? (
          !loading.error && <LoadingRows rows={3} />
        ) : dates.length === 0 ? (
          <p className="py-4 text-muted">{t.recurring.noPending}</p>
        ) : (
          <ul className="penny-rows">
            {dates.map((date) => {
              const shownDate = formatDisplayDate(date, language);
              return (
                <li key={date} className="py-2.5 flex items-center gap-2">
                  <span className="flex-1 min-w-0">
                    <span className="penny-row-title tabular-nums">{shownDate}</span>
                    <span className="penny-row-detail">
                      {formatRelativeDays(daysUntil(date, todayYMD()), language)}
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-1.5">
                    <Button
                      aria-label={`${t.common.confirm}: ${shownDate}`}
                      onClick={() => setToConfirm(date)}
                    >
                      {t.common.confirm}
                    </Button>
                    <Button
                      variant="outline" aria-label={`${t.recurring.skipOccurrence}: ${shownDate}`}
                      onClick={() => setToSkip(date)}
                    >
                      {t.recurring.skipOccurrence}
                    </Button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {dates && nextCursor && !loading.error && (
          <LoadOnScroll
            rowCount={dates.length} onLoadMore={() => void loadMore(nextCursor)}
            busy={loading.busy} error={null}
          />
        )}
      </Modal>

      {toConfirm && (
        <ConfirmPaymentDialog
          plan={plan} scheduledDate={toConfirm}
          onClose={() => setToConfirm(null)} onSaved={reloadAll}
        />
      )}
      {toSkip && (
        <SkipPaymentDialog
          plan={plan} scheduledDate={toSkip}
          onClose={() => setToSkip(null)}
          onSkipped={reloadAll}
        />
      )}
    </>
  );
}
