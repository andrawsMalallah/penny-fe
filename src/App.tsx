import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NoticeProvider } from './context/NoticeContext';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider, useI18n } from './i18n/useI18n';
import {
  DEFAULT_ACTIVITY_FILTERS,
  buildHashRoute,
  parseHashRoute,
  type ActivityFilters,
  type AppRouteName,
  type ParsedRoute,
} from './utils/router';
import { goBackOrOpen, openPage } from './utils/pageHistory';
import { usePageStartsAtTop } from './utils/usePageStartsAtTop';
import { AppShell } from './components/layout/AppShell';
import { Button } from './components/ui/Button';
import { dialogHistory } from './components/ui/dialogHistory';
import { AuthFlow } from './features/auth/AuthFlow';
import { OverviewPage } from './features/overview/OverviewPage';
import { ActivityPage } from './features/activity/ActivityPage';
import { AccountsPage } from './features/accounts/AccountsPage';
import { GroupsPage } from './features/accounts/GroupsPage';
import { CategoriesPage } from './features/categories/CategoriesPage';
import { MorePage } from './features/more/MorePage';
import { DebtsPage } from './features/debts/DebtsPage';
import { DebtDetailPage } from './features/debts/DebtDetailPage';
import { BudgetsPage } from './features/budgets/BudgetsPage';
import { RecurringPage } from './features/recurring/RecurringPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TransactionModal } from './features/activity/TransactionModal';

function PennyAppContent() {
  const { loading, user, twoFactorPending, sessionCheckFailed, refreshSession } = useAuth();
  const { t } = useI18n();

  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '')
  );
  const page = `${route.name}/${route.debtId ?? ''}/${route.settingsSection ?? ''}`;
  usePageStartsAtTop(page);
  const [newEntryOpen, setNewEntryOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  // Set while Recurring was opened by pressing a plan on Overview.
  const [highlightedPlanId, setHighlightedPlanId] = useState<number | null>(null);

  // The highlight is for that one visit, not for later ones.
  useEffect(() => {
    if (!user || route.name !== 'recurring') setHighlightedPlanId(null);
  }, [user, route.name]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (parsed.name === 'activity' && /[?&](account_search|category_search)=/.test(window.location.hash)) {
        window.history.replaceState(null, '', buildHashRoute(parsed));
      }
      setRoute(parsed);
    };
    window.addEventListener('hashchange', onHashChange);
    onHashChange();
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Partial<ParsedRoute> & { name: AppRouteName }) => {
    const hash = buildHashRoute(next);
    // A closing dialog still removes its history entry, which would undo a new address.
    dialogHistory.whenClosed(() => {
      if (window.location.hash !== hash) openPage(hash);
      else setRoute(parseHashRoute(hash));
    });
  }, []);

  const goBack = (usualPage: AppRouteName) =>
    dialogHistory.whenClosed(() => goBackOrOpen(buildHashRoute({ name: usualPage })));

  const handleUpdateActivityFilters = useCallback(
    (filters: ActivityFilters) => {
      const hash = buildHashRoute({ name: 'activity', activity: filters });
      dialogHistory.whenClosed(() => {
        window.history.replaceState(null, '', hash);
        setRoute(parseHashRoute(hash));
      });
    },
    []
  );

  const openEntries = (filters: Partial<ActivityFilters>) =>
    navigate({ name: 'activity', activity: { ...DEFAULT_ACTIVITY_FILTERS, ...filters } });
  const openAccountEntries = (accountId: number) => openEntries({ account: String(accountId) });

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-page text-muted" role="status" aria-label={t.common.loading}>
        <div className="w-44 text-center space-y-4">
          <img src="/penny-mark.svg" alt="" className="w-12 h-12 rounded-xl mx-auto" />
          <div>
            <p className="text-xl font-bold text-ink">{t.appName}</p>
            <p className="mt-1 text-sm">{t.common.loading}</p>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-track" aria-hidden="true">
            <span className="penny-loading-bar block h-full w-1/3 rounded-full bg-accent" />
          </div>
        </div>
      </div>
    );
  }

  if (sessionCheckFailed) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-page px-4 text-ink">
        <div role="alert" className="w-full max-w-md p-6 text-center">
          <img src="/penny-mark.svg" alt="" className="w-12 h-12 rounded-xl mx-auto" />
          <h1 className="mt-4 text-xl font-semibold">{t.common.sessionCheckFailedTitle}</h1>
          <p className="mt-2 text-sm text-muted">
            {t.common.sessionCheckFailedBody}
          </p>
          <Button className="mt-5" onClick={() => void refreshSession()}>{t.common.retry}</Button>
        </div>
      </div>
    );
  }

  if (!user || twoFactorPending) {
    return <AuthFlow />;
  }

  return (
    <NoticeProvider page={page} onUndone={() => setRefreshTick((v) => v + 1)}>
      <AppShell
        currentRoute={route.name}
        onNavigate={(name) => navigate({ name })}
        onNewEntry={() => setNewEntryOpen(true)}
      >
        {route.name === 'overview' && (
          <OverviewPage
            onNavigate={(name) => navigate({ name })}
            onOpenDebt={(debtId) => navigate({ name: 'debt-detail', debtId })}
            onOpenPlan={(planId) => {
              setHighlightedPlanId(planId);
              navigate({ name: 'recurring' });
            }}
            onOpenAccount={openAccountEntries}
            onNewEntry={() => setNewEntryOpen(true)}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'activity' && (
          <ActivityPage
            filters={route.activity}
            onUpdateFilters={handleUpdateActivityFilters}
            onOpenDebt={(debtId) => navigate({ name: 'debt-detail', debtId })}
            onNewEntry={() => setNewEntryOpen(true)}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'accounts' && (
          <AccountsPage
            groupId={route.groupId}
            onShowAllGroups={() => navigate({ name: 'accounts' })}
            onOpenAccount={openAccountEntries}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'groups' && (
          <GroupsPage
            onOpenGroup={(groupId) => navigate({ name: 'accounts', groupId })}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'categories' && <CategoriesPage refreshTrigger={refreshTick} />}

        {route.name === 'more' && <MorePage onNavigate={(name) => navigate({ name })} />}

        {route.name === 'debts' && (
          <DebtsPage
            onOpenDebt={(debtId) => navigate({ name: 'debt-detail', debtId })}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'debt-detail' && route.debtId && (
          <DebtDetailPage
            debtId={route.debtId}
            onBack={() => goBack('debts')}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'budgets' && (
          <BudgetsPage
            month={route.month}
            onChangeMonth={(month) => navigate({ name: 'budgets', month })}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'recurring' && (
          <RecurringPage
            // Other plans, or the menu, start the page again with its usual filters.
            key={`${route.accountId}/${route.categoryId}`}
            accountId={route.accountId}
            categoryId={route.categoryId}
            highlightedPlanId={highlightedPlanId}
            refreshTrigger={refreshTick}
          />
        )}

        {(route.name === 'analytics' || route.name === 'monthly') && (
          <AnalyticsPage
            view={route.name === 'monthly' ? 'monthly' : 'period'}
            month={route.month}
            onChangeView={(view, month) =>
              navigate({ name: view === 'monthly' ? 'monthly' : 'analytics', month })
            }
            onOpenEntries={openEntries}
            refreshTrigger={refreshTick}
          />
        )}

        {route.name === 'settings' && (
          <SettingsPage
            section={route.settingsSection}
            onBack={() => goBack('settings')}
            onOpenSection={(settingsSection) => navigate({ name: 'settings', settingsSection })}
          />
        )}
      </AppShell>

      <TransactionModal
        open={newEntryOpen}
        onClose={() => setNewEntryOpen(false)}
        onSaved={() => {
          setRefreshTick((v) => v + 1);
        }}
      />
    </NoticeProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <PennyAppContent />
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
