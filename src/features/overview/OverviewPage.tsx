import { useState } from 'react';
import {
  accountsApi, analyticsApi, budgetsApi, debtsApi, recurringApi, transactionsApi,
} from '../../api/endpoints';
import type { Transaction } from '../../api/types';
import { NewEntryButton } from '../../components/layout/NewEntryButton';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { Section } from '../../components/ui/Section';
import { useI18n } from '../../i18n/useI18n';
import { currentMonthYM, getDeviceTimezone, shiftDays, todayYMD } from '../../utils/date';
import { loadAllPages } from '../../utils/loadPages';
import { budgetsNeedingAttention } from '../../utils/moneyRecords';
import type { AppRouteName } from '../../utils/router';
import { useLoaded } from '../../utils/useLoaded';
import { AccountRow } from '../accounts/AccountRow';
import { EntryRow } from '../activity/EntryRow';
import { OpenedEntry } from '../activity/OpenedEntry';
import { BudgetUsage } from '../budgets/BudgetUsage';
import { CategoryMark } from '../categories/CategoryMark';
import { DUE_SOON_DAYS } from '../debts/dueSoon';
import { BalanceSummary } from './BalanceSummary';
import { DueDebts } from './DueDebts';
import { accountsWithMostMoney } from './topAccounts';
import { WaitingPlans } from './WaitingPlans';

/** Each section shows this many, with a button to the page with all of them. */
const SHOWN_PER_SECTION = 5;

async function loadTopAccounts() {
  const open = await loadAllPages((page) => accountsApi.listAccounts({ archived: 'false', page }));
  if (open.length > 0) {
    return { rows: accountsWithMostMoney(open, SHOWN_PER_SECTION), isNewUser: false };
  }
  const every = await accountsApi.listAccounts({ archived: 'all', page: 1 });
  return { rows: open, isNewUser: every.count === 0 };
}

interface OverviewPageProps {
  onNavigate: (route: AppRouteName) => void;
  onOpenAccount: (accountId: number) => void;
  onOpenDebt: (debtId: number) => void;
  /** Opens Recurring with this plan highlighted. */
  onOpenPlan: (planId: number) => void;
  onNewEntry: () => void;
  refreshTrigger: number;
}

export function OverviewPage({
  onNavigate, onOpenAccount, onOpenDebt, onOpenPlan, onNewEntry, refreshTrigger,
}: OverviewPageProps) {
  const { t, categoryLabel } = useI18n();
  const [changes, setChanges] = useState(0);
  const loadKey = `${refreshTrigger}/${changes}`;
  const loadAgain = () => setChanges((count) => count + 1);
  const timezone = getDeviceTimezone();

  // Every part loads on its own, so one failure leaves the rest of the page working.
  const summary = useLoaded(() => analyticsApi.getSummary({ period: 'this_month', timezone }), loadKey);
  const accounts = useLoaded(loadTopAccounts, loadKey);
  const recent = useLoaded(() => transactionsApi.list({ page: 1 }), loadKey);
  const budgets = useLoaded(
    // Every page, because a budget over its limit can be on any of them.
    () => loadAllPages((page) => budgetsApi.list(currentMonthYM(timezone), page)),
    loadKey
  );
  const dueDebts = useLoaded(
    () => debtsApi.list({ status: 'open', due_by: shiftDays(todayYMD(timezone), DUE_SOON_DAYS), page: 1 }),
    loadKey
  );
  const waitingPlans = useLoaded(() => recurringApi.listWaiting(timezone), loadKey);

  const [openedEntry, setOpenedEntry] = useState<Transaction | null>(null);

  const attentionBudgets = budgetsNeedingAttention(budgets.data ?? []);

  return (
    <>
      <PageHeader
        title={t.overview.title}
        actions={<NewEntryButton onClick={onNewEntry} />}
      />

      <div className="penny-divided penny-overview">
        <LoadedContent source={summary} rows={3}>
          {(loaded) => <BalanceSummary summary={loaded} />}
        </LoadedContent>

        <div className="penny-divided-columns">
          <div className="penny-divided-column lg:col-start-2 lg:row-start-1">
            {(Boolean(dueDebts.data?.count) || Boolean(dueDebts.error)) && (
              <Section
                className="penny-divided-section"
                title={t.overview.dueDebts}
                link={{ label: t.common.seeAll, onOpen: () => onNavigate('debts') }}
              >
                <LoadedContent source={dueDebts}>
                  {(loaded) => (
                    <DueDebts
                      debts={loaded.results.slice(0, SHOWN_PER_SECTION)}
                      onOpenDebt={onOpenDebt}
                    />
                  )}
                </LoadedContent>
              </Section>
            )}

            {(Boolean(waitingPlans.data?.count) || Boolean(waitingPlans.error)) && (
              <Section
                className="penny-divided-section"
                title={t.overview.duePlans}
                link={{ label: t.common.seeAll, onOpen: () => onNavigate('recurring') }}
              >
                <LoadedContent source={waitingPlans}>
                  {(loaded) => (
                    <WaitingPlans
                      plans={loaded.results.slice(0, SHOWN_PER_SECTION)}
                      onOpenPlan={onOpenPlan}
                    />
                  )}
                </LoadedContent>
              </Section>
            )}

            {(attentionBudgets.length > 0 || Boolean(budgets.error)) && (
              <Section
                className="penny-divided-section"
                title={t.overview.budgetAlerts}
                link={{ label: t.common.seeAll, onOpen: () => onNavigate('budgets') }}
              >
                <LoadedContent source={budgets}>
                  {() => (
                    <ul className="penny-rows">
                      {attentionBudgets.slice(0, SHOWN_PER_SECTION).map((budget) => (
                        <ListRow
                          key={budget.category_id}
                          mark={<CategoryMark icon={budget.icon} name={categoryLabel(budget)} />}
                          title={categoryLabel(budget)}
                        >
                          <BudgetUsage budget={budget} name={categoryLabel(budget)} />
                        </ListRow>
                      ))}
                    </ul>
                  )}
                </LoadedContent>
              </Section>
            )}

            <Section
              className="penny-divided-section"
              title={t.nav.accounts}
              link={{ label: t.common.seeAll, onOpen: () => onNavigate('accounts') }}
            >
              <LoadedContent source={accounts}>
                {(loaded) => loaded.rows.length === 0 ? (
                  <EmptyState
                    title={loaded.isNewUser ? t.overview.noAccountsYet : t.overview.noOpenAccounts}
                    action={
                      <Button onClick={() => onNavigate('accounts')}>
                        {loaded.isNewUser ? t.overview.createFirstAccount : t.common.seeAll}
                      </Button>
                    }
                  />
                ) : (
                  <ul className="penny-rows">
                    {loaded.rows.map((account) => (
                      <AccountRow
                        key={account.id}
                        account={account}
                        detail={account.group_name}
                        onOpen={() => onOpenAccount(account.id)}
                      />
                    ))}
                  </ul>
                )}
              </LoadedContent>
            </Section>
          </div>

          <Section
            className="penny-divided-section lg:col-start-1 lg:row-start-1"
            title={t.overview.recentActivity}
            link={{ label: t.common.seeAll, onOpen: () => onNavigate('activity') }}
          >
            <LoadedContent source={recent} rows={5}>
              {(loaded) => loaded.results.length === 0 ? (
                <EmptyState title={t.activity.noEntries} />
              ) : (
                <ul className="penny-rows">
                  {loaded.results.slice(0, SHOWN_PER_SECTION).map((entry) => (
                    <EntryRow key={entry.id} entry={entry} showsDate onOpen={() => setOpenedEntry(entry)} />
                  ))}
                </ul>
              )}
            </LoadedContent>
          </Section>
        </div>
      </div>

      <OpenedEntry
        entry={openedEntry}
        onClose={() => setOpenedEntry(null)}
        onOpenDebt={onOpenDebt}
        onChanged={loadAgain}
      />
    </>
  );
}
