import { useEffect, useRef, useState } from 'react';
import { CalendarCheck2, Pause, Pencil, Play, Square, Trash2 } from 'lucide-react';
import { accountsApi, recurringApi } from '../../api/endpoints';
import type {
  ListedPlan, RecurringFrequency, RecurringPlan, RecurringState,
} from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ConfirmAction, type ConfirmActionProps } from '../../components/ui/ConfirmAction';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { FilterChips, type FilterChip } from '../../components/ui/FilterChips';
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet';
import { SelectField } from '../../components/ui/FormField';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions, type RowAction } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate, getDeviceTimezone } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import type { CurrencyCode } from '../../utils/money';
import { useDebounced } from '../../utils/useDebounced';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { AccountField } from '../accounts/AccountPicker';
import { CategoryFilterField } from '../categories/CategoryFilterField';
import { CategoryMark } from '../categories/CategoryMark';
import { PlanDialog } from './PlanDialog';
import { WaitingDatesDialog } from './WaitingDatesDialog';

/** The server stops counting here. */
const MOST_WAITING_COUNTED = 100;

/** "attention" is every plan with a payment to confirm or skip, active or paused. */
type StateFilter = RecurringState | 'attention' | 'all';
interface PlanFilters {
  frequency: '' | RecurringFrequency;
  account: string;
  category: string;
  kind: '' | 'income' | 'expense';
  currency: '' | CurrencyCode;
}
const NO_FILTERS: PlanFilters = { frequency: '', account: '', category: '', kind: '', currency: '' };

interface RecurringPageProps {
  /** Starts on every plan of one account or category, for whatever keeps it from being archived. */
  accountId?: number;
  categoryId?: number;
  /** A plan pressed on Overview, highlighted in the list. */
  highlightedPlanId: number | null;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function RecurringPage({
  accountId, categoryId, highlightedPlanId, refreshTrigger,
}: RecurringPageProps) {
  const { t, language, format, categoryLabel } = useI18n();
  const { showNotice } = useNotice();
  const [state, setState] = useState<StateFilter>(accountId || categoryId ? 'all' : 'attention');
  const [filters, setFilters] = useState<PlanFilters>({
    ...NO_FILTERS, account: String(accountId ?? ''), category: String(categoryId ?? ''),
  });
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  const [filtersOpen, setFiltersOpen] = useState(false);

  // A new plan is edited as null; undefined means that the dialog is closed.
  const [editedPlan, setEditedPlan] = useState<RecurringPlan | null | undefined>();
  const [answeredPlan, setAnsweredPlan] = useState<RecurringPlan | null>(null);
  const [confirming, setConfirming] = useState<Omit<ConfirmActionProps, 'onClose'> | null>(null);
  const [blockedPlan, setBlockedPlan] = useState<ListedPlan | null>(null);
  const [stateError, setStateError] = useState<unknown>(null);

  const timezone = getDeviceTimezone();
  const plans = useLoaded(async () => {
    const listed = await loadAllPages((page) => recurringApi.list({
      timezone,
      state: state === 'attention' ? 'all' : state,
      page,
      search: search || undefined,
      frequency: filters.frequency || undefined,
      account: filters.account || undefined,
      category: filters.category || undefined,
      kind: filters.kind || undefined,
      currency: filters.currency || undefined,
    }));
    return state === 'attention' ? listed.filter((plan) => plan.waiting_count > 0) : listed;
  }, `${JSON.stringify(filters)}/${state}/${search}/${refreshTrigger}`);

  const highlightedRowRef = useRef<HTMLLIElement>(null);
  const highlightShownRef = useRef(false);
  // Only once, when the rows first appear, so that later changes do not move the page.
  useEffect(() => {
    if (!plans.data || highlightShownRef.current) return;
    highlightShownRef.current = true;
    highlightedRowRef.current?.scrollIntoView({ block: 'center' });
  }, [plans.data]);

  const names = useLoaded(async () => {
    const [account, category] = await Promise.all([
      filters.account ? accountsApi.getAccount(Number(filters.account)) : null,
      filters.category ? accountsApi.getCategory(Number(filters.category)) : null,
    ]);
    return { account, category };
  }, `${filters.account}/${filters.category}`);

  const reload = async () => {
    setStateError(null);
    await plans.reload();
  };
  const showSavedPlan = async () => {
    // A new plan rarely has a payment waiting yet, so it would be missing from that list.
    if (editedPlan === null && state === 'attention') setState('active');
    await reload();
  };
  const change = (changes: Partial<PlanFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));

  const waitingCount = (plan: ListedPlan) =>
    plan.waiting_count >= MOST_WAITING_COUNTED ? `${MOST_WAITING_COUNTED}+` : String(plan.waiting_count);
  const categoryName = (plan: RecurringPlan) =>
    plan.category === null ? null : categoryLabel({
      name_en: plan.category_name_en, name_ar: plan.category_name_ar, name: plan.category_name,
    });

  const changeState = async (plan: ListedPlan, nextState: RecurringState) => {
    await recurringApi.changeState(plan.id, { version: plan.version, state: nextState, timezone });
    await reload();
    showNotice(t.notices.planStates[nextState]);
  };
  const changeStateAtOnce = (plan: ListedPlan, nextState: RecurringState) =>
    changeState(plan, nextState).catch(setStateError);

  const pause = (plan: ListedPlan) => {
    if (plan.waiting_count === 0) {
      void changeStateAtOnce(plan, 'paused');
      return;
    }
    setConfirming({
      title: t.recurring.pauseConfirmTitle,
      body: format(t.recurring.pauseConfirmBody, { count: waitingCount(plan) }),
      confirmLabel: t.recurring.pause,
      action: () => changeState(plan, 'paused'),
    });
  };
  const stop = (plan: ListedPlan) => {
    if (plan.waiting_count > 0) {
      setBlockedPlan(plan);
      return;
    }
    setConfirming({
      title: t.recurring.stopConfirmTitle,
      body: t.recurring.stopConfirmBody,
      confirmLabel: t.recurring.stop,
      destructive: true,
      action: () => changeState(plan, 'stopped'),
    });
  };
  const deleteStopped = (plan: ListedPlan) => setConfirming({
    title: t.recurring.deleteStoppedTitle,
    body: t.recurring.deleteStoppedBody,
    confirmLabel: t.common.delete,
    destructive: true,
    action: async () => {
      await recurringApi.deleteStopped(plan.id, plan.version);
      await reload();
      showNotice(t.notices.deleted.plan);
    },
  });

  const actionsOf = (plan: ListedPlan): RowAction[] => {
    if (plan.state === 'stopped') {
      return [{ label: t.common.delete, icon: Trash2, onSelect: () => deleteStopped(plan) }];
    }
    return [
      ...(plan.waiting_count > 0
        ? [{
            label: t.recurring.viewPending, icon: CalendarCheck2,
            onSelect: () => setAnsweredPlan(plan),
          }]
        : []),
      { label: t.common.edit, icon: Pencil, onSelect: () => setEditedPlan(plan) },
      plan.state === 'active'
        ? { label: t.recurring.pause, icon: Pause, onSelect: () => pause(plan) }
        : {
            label: t.recurring.resume, icon: Play,
            onSelect: () => void changeStateAtOnce(plan, 'active'),
          },
      { label: t.recurring.stop, icon: Square, onSelect: () => stop(plan) },
    ];
  };

  const stateLabel = (option: StateFilter) => {
    if (option === 'all') return t.common.all;
    return option === 'attention' ? t.recurring.needsAttention : t.recurring.states[option];
  };
  const emptyTitles: Partial<Record<StateFilter, string>> = {
    active: t.recurring.noPlans,
    attention: t.recurring.noPending,
  };

  const chips: FilterChip[] = [];
  const addChip = (key: keyof PlanFilters, label: string) =>
    chips.push({ key, label, onRemove: () => change({ [key]: '' }) });
  if (filters.kind) addChip('kind', t.activity.kinds[filters.kind]);
  if (filters.frequency) addChip('frequency', t.recurring[filters.frequency]);
  if (filters.account) addChip('account', names.data?.account?.name ?? t.common.account);
  if (filters.category) {
    const category = names.data?.category;
    addChip('category', category ? categoryLabel(category) : t.common.category);
  }
  if (filters.currency) addChip('currency', filters.currency);

  return (
    <>
      <PageHeader
        title={t.recurring.title}
        actions={<Button onClick={() => setEditedPlan(null)}>{t.recurring.newPlan}</Button>}
      />

      <section aria-label={t.recurring.plans} className="space-y-3">
        <div className="flex gap-2.5">
          <SearchField
            id="plan-search" label={t.common.search} value={searchText}
            onChange={setSearchText}
          />
          <FilterButton activeCount={chips.length} onOpen={() => setFiltersOpen(true)} />
        </div>
        <div role="group" aria-label={t.common.status} className="penny-pills penny-pills-scroll">
          {(['attention', 'active', 'paused', 'stopped', 'all'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={state === option}
              onClick={() => setState(option)}
              className="penny-pill"
            >
              {stateLabel(option)}
            </button>
          ))}
        </div>
        <FilterChips chips={chips} />
        <ErrorAlert error={stateError} onRetry={() => void reload()} />
        <LoadedContent source={plans}>
          {(loaded) => loaded.length === 0 ? (
            <EmptyState
              title={chips.length > 0 || search ? t.common.noData : emptyTitles[state] ?? t.common.noData}
            />
          ) : (
            <ul className="penny-rows">
              {loaded.map((plan) => (
                <ListRow
                  key={plan.id}
                  ref={plan.id === highlightedPlanId ? highlightedRowRef : undefined}
                  highlighted={plan.id === highlightedPlanId}
                  mark={<CategoryMark icon={plan.category_icon} name={plan.name} />}
                  title={plan.name}
                  detail={joinDetails([
                    t.recurring[plan.frequency],
                    categoryName(plan) ?? t.activity.kinds[plan.kind],
                    plan.account_name,
                    (state === 'all' || state === 'attention') && t.recurring.states[plan.state],
                    plan.end_date && format(t.recurring.until, {
                      date: formatDisplayDate(plan.end_date, language),
                    }),
                  ])}
                  end={
                    <CurrencyAmount
                      amount={plan.amount} currency={plan.currency}
                      tone={plan.kind === 'income' ? 'positive' : 'inherit'}
                      showSign={plan.kind === 'income'}
                    />
                  }
                  onOpen={plan.state === 'stopped' ? undefined : () => setEditedPlan(plan)}
                  actions={<RowActions name={plan.name} actions={actionsOf(plan)} />}
                >
                  {plan.waiting_count > 0 && (
                    <span className="block text-sm font-medium text-warn">
                      {format(t.recurring.waitingCount, { count: waitingCount(plan) })}
                    </span>
                  )}
                  {plan.state !== 'stopped' && (plan.account_archived || plan.category_archived) && (
                    <span className="block text-sm text-warn">{t.recurring.needsActiveChoice}</span>
                  )}
                </ListRow>
              ))}
            </ul>
          )}
        </LoadedContent>
      </section>

      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        noFilters={NO_FILTERS}
        onApply={change}
      >
        {(draft, changeDraft) => (
          <>
            <SelectField
              id="plan-filter-kind" label={t.activity.kind} value={draft.kind}
              onValueChange={(kind) => changeDraft({ kind: kind as PlanFilters['kind'] })}
              choices={[
                { value: '', label: t.common.all },
                { value: 'expense', label: t.activity.kinds.expense },
                { value: 'income', label: t.activity.kinds.income },
              ]}
            />
            <SelectField
              id="plan-filter-frequency" label={t.recurring.frequency} value={draft.frequency}
              onValueChange={(frequency) =>
                changeDraft({ frequency: frequency as PlanFilters['frequency'] })}
              choices={[
                { value: '', label: t.common.all },
                { value: 'weekly', label: t.recurring.weekly },
                { value: 'monthly', label: t.recurring.monthly },
                { value: 'yearly', label: t.recurring.yearly },
              ]}
            />
            <SelectField
              id="plan-filter-currency" label={t.common.currency} value={draft.currency}
              onValueChange={(currency) =>
                changeDraft({ currency: currency as PlanFilters['currency'] })}
              choices={[
                { value: '', label: t.common.all },
                { value: 'IQD', label: 'IQD' },
                { value: 'USD', label: 'USD' },
              ]}
            />
            <AccountField
              id="plan-filter-account" emptyChoice="all" value={draft.account}
              onChange={(account) => changeDraft({ account })}
            />
            <CategoryFilterField
              id="plan-filter-category" value={draft.category}
              onChange={(category) => changeDraft({ category })}
            />
          </>
        )}
      </FilterSheet>

      {editedPlan !== undefined && (
        <PlanDialog plan={editedPlan} onClose={() => setEditedPlan(undefined)} onSaved={showSavedPlan} />
      )}
      {answeredPlan && (
        <WaitingDatesDialog
          key={answeredPlan.id}
          plan={answeredPlan}
          refreshTrigger={refreshTrigger}
          onClose={() => setAnsweredPlan(null)}
          onChanged={reload}
        />
      )}
      {confirming && <ConfirmAction {...confirming} onClose={() => setConfirming(null)} />}
      {blockedPlan && (
        <ConfirmDialog
          open
          title={t.recurring.stopBlockedTitle}
          body={format(t.recurring.stopBlockedBody, { count: waitingCount(blockedPlan) })}
          confirmLabel={t.recurring.viewPending}
          onClose={() => setBlockedPlan(null)}
          onConfirm={() => { setBlockedPlan(null); setAnsweredPlan(blockedPlan); }}
        />
      )}
    </>
  );
}
