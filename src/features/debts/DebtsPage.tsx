import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { accountsApi, analyticsApi, debtsApi } from '../../api/endpoints';
import type { Debt, DebtDirection } from '../../api/types';
import { ArchivedLock } from '../../components/ui/ArchivedLock';
import { Button } from '../../components/ui/Button';
import { CurrencyAmount } from '../../components/ui/CurrencyAmount';
import { Figure } from '../../components/ui/Figure';
import { FilterChips, type FilterChip } from '../../components/ui/FilterChips';
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet';
import { FieldShell } from '../../components/ui/FormField';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { MoneyPair } from '../../components/ui/MoneyPair';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { Segments } from '../../components/ui/Segments';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate, getDeviceTimezone } from '../../utils/date';
import { joinDetails } from '../../utils/joinDetails';
import { compareDecimals, formatMoney, type CurrencyCode } from '../../utils/money';
import { isLockedRecord } from '../../utils/moneyRecords';
import { useDebounced } from '../../utils/useDebounced';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { DebtDialog } from './DebtDialog';
import { DeleteDebtDialog } from './DeleteDebtDialog';
import { DueDateLabel } from './DueDateLabel';
import { PeopleList } from './PeopleList';
import { groupByPerson } from './personGroups';

type StatusFilter = 'open' | 'settled' | 'all';
interface DebtFilters {
  direction: '' | DebtDirection;
  currency: '' | CurrencyCode;
  person: string;
}
const NO_FILTERS: DebtFilters = { direction: '', currency: '', person: '' };

interface DebtsPageProps {
  onOpenDebt: (id: number) => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function DebtsPage({ onOpenDebt, refreshTrigger }: DebtsPageProps) {
  const { t, language } = useI18n();
  const [tab, setTab] = useState<'debts' | 'people'>('debts');
  const [status, setStatus] = useState<StatusFilter>('open');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  const [filtersOpen, setFiltersOpen] = useState(false);
  // A new debt is edited as null; undefined means that the dialog is closed.
  const [editedDebt, setEditedDebt] = useState<Debt | null | undefined>();
  const [debtToDelete, setDebtToDelete] = useState<Debt | null>(null);

  const position = useLoaded(
    async () => (await analyticsApi.getSummary({
      period: 'this_month', timezone: getDeviceTimezone(),
    })).position,
    String(refreshTrigger)
  );
  const debts = useLoaded(
    () => loadAllPages((page) => debtsApi.list({
      person: filters.person || undefined,
      person_search: search || undefined,
      direction: filters.direction || undefined,
      currency: filters.currency || undefined,
      status,
      by_person: true,
      page,
    })),
    JSON.stringify([filters, search, status, refreshTrigger])
  );
  const personName = useLoaded(
    async () => (filters.person ? (await accountsApi.getDebtPerson(Number(filters.person))).name : null),
    filters.person
  );
  const reload = async () => {
    await Promise.all([debts.reload(), position.reload()]);
  };

  const change = (changes: Partial<DebtFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));
  const chips: FilterChip[] = [];
  if (filters.direction) {
    chips.push({
      key: 'direction', label: t.debts.directions[filters.direction],
      onRemove: () => change({ direction: '' }),
    });
  }
  if (filters.currency) {
    chips.push({ key: 'currency', label: filters.currency, onRemove: () => change({ currency: '' }) });
  }
  if (filters.person) {
    chips.push({
      key: 'person', label: personName.data ?? t.debts.person,
      onRemove: () => change({ person: '' }),
    });
  }

  const debtRow = (debt: Debt) => (
    <ListRow
      key={debt.id}
      title={t.debts.directions[debt.direction]}
      detail={joinDetails([
        debt.status === 'settled' && t.debts.statusSettled,
        (debt.status === 'settled' || !debt.due_date) && formatDisplayDate(debt.date, language),
        debt.note,
      ])}
      end={
        <>
          <CurrencyAmount
            amount={debt.status === 'settled' ? debt.amount : debt.remaining}
            currency={debt.currency}
          />
          {debt.status === 'open' && compareDecimals(debt.total_repaid, '0') > 0 && (
            <span className="block text-sm font-normal text-muted">
              / <CurrencyAmount amount={debt.amount} currency={debt.currency} />
            </span>
          )}
        </>
      }
      onOpen={() => onOpenDebt(debt.id)}
      actions={!isLockedRecord(debt) && (
        <RowActions
          name={joinDetails([debt.person_name, formatMoney(debt.amount, debt.currency, language)])}
          actions={[
            { label: t.debts.editDebt, icon: Pencil, onSelect: () => setEditedDebt(debt) },
            { label: t.common.delete, icon: Trash2, onSelect: () => setDebtToDelete(debt) },
          ]}
        />
      )}
    >
      {debt.due_date && debt.status === 'open' && <DueDateLabel dueDate={debt.due_date} />}
      {isLockedRecord(debt) && <span className="block"><ArchivedLock /></span>}
    </ListRow>
  );

  return (
    <>
      <PageHeader
        title={t.debts.title}
        actions={<Button onClick={() => setEditedDebt(null)}>{t.debts.newDebt}</Button>}
      />

      <LoadedContent source={position} rows={1}>
        {({ IQD, USD }) => (
          <dl className="penny-figures text-xl">
            <Figure label={t.debts.directions.owed_to_me}>
              <MoneyPair iqd={IQD.owed_to_me} usd={USD.owed_to_me} tone="positive" />
            </Figure>
            <Figure label={t.debts.directions.i_owe}><MoneyPair iqd={IQD.i_owe} usd={USD.i_owe} /></Figure>
          </dl>
        )}
      </LoadedContent>

      <Segments
        forPage
        label={t.debts.title}
        options={[
          { value: 'debts', label: t.debts.tabDebts },
          { value: 'people', label: t.debts.tabPeople },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'people' ? (
        <PeopleList
          refreshTrigger={refreshTrigger}
          onShowDebts={(person) => {
            setFilters({ ...NO_FILTERS, person: String(person.id) });
            setSearchText('');
            setStatus('all');
            setTab('debts');
          }}
          onDeleted={(person) => {
            if (filters.person === String(person.id)) change({ person: '' });
          }}
        />
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex gap-2.5">
              <SearchField
                id="debt-search" label={t.debts.searchByPerson} value={searchText}
                onChange={setSearchText}
              />
              <FilterButton activeCount={chips.length} onOpen={() => setFiltersOpen(true)} />
            </div>
            <div role="group" aria-label={t.common.status} className="penny-pills">
              {(['open', 'settled', 'all'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={status === option}
                  onClick={() => setStatus(option)}
                  className="penny-pill"
                >
                  {option === 'open' ? t.debts.statusOpen
                    : option === 'settled' ? t.debts.statusSettled : t.common.all}
                </button>
              ))}
            </div>
            <FilterChips chips={chips} />
          </div>

          <LoadedContent source={debts}>
            {(loaded) => loaded.length === 0 ? (
              <EmptyState
                title={status === 'open' && chips.length === 0 && !search ? t.debts.noOpenDebts : t.common.noData}
              />
            ) : (
              <div className="space-y-6">
                {groupByPerson(loaded).map((group) => (
                  <section key={group.person} aria-labelledby={`debts-of-${group.person}`}>
                    <h2 id={`debts-of-${group.person}`} className="penny-group-heading">{group.name}</h2>
                    <ul className="penny-rows">{group.debts.map(debtRow)}</ul>
                  </section>
                ))}
              </div>
            )}
          </LoadedContent>
        </>
      )}

      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        noFilters={NO_FILTERS}
        onApply={change}
      >
        {(draft, changeDraft) => (
          <>
            <div>
              <p className="penny-label" aria-hidden="true">{t.debts.direction}</p>
              <Segments
                label={t.debts.direction}
                options={[
                  { value: '', label: t.common.all },
                  { value: 'owed_to_me', label: t.debts.directions.owed_to_me },
                  { value: 'i_owe', label: t.debts.directions.i_owe },
                ]}
                value={draft.direction}
                onChange={(direction) => changeDraft({ direction })}
              />
            </div>
            <div>
              <p className="penny-label" aria-hidden="true">{t.common.currency}</p>
              <Segments
                label={t.common.currency}
                options={[
                  { value: '', label: t.common.all },
                  { value: 'IQD', label: 'IQD' },
                  { value: 'USD', label: 'USD' },
                ]}
                value={draft.currency}
                onChange={(currency) => changeDraft({ currency })}
              />
            </div>
            <FieldShell id="debt-filter-person" label={t.debts.person}>
              {() => (
                <SearchableSelect
                  id="debt-filter-person" label={t.debts.person} emptyLabel={t.common.all}
                  value={draft.person} onChange={(person) => changeDraft({ person })}
                  loadPage={(listPage) => accountsApi.listDebtPeople({ archived: 'all', page: listPage })}
                  getById={accountsApi.getDebtPerson} getLabel={(person) => person.name}
                />
              )}
            </FieldShell>
          </>
        )}
      </FilterSheet>

      {editedDebt !== undefined && (
        <DebtDialog debt={editedDebt} onClose={() => setEditedDebt(undefined)} onSaved={reload} />
      )}
      {debtToDelete && (
        <DeleteDebtDialog
          debt={debtToDelete}
          onClose={() => setDebtToDelete(null)}
          onDeleted={reload}
        />
      )}

    </>
  );
}
