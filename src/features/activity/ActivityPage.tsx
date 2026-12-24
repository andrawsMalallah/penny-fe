import { useState } from 'react';
import { Download } from 'lucide-react';
import type { Transaction } from '../../api/types';
import { NewEntryButton } from '../../components/layout/NewEntryButton';
import { Button } from '../../components/ui/Button';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet';
import { FormField } from '../../components/ui/FormField';
import { LoadOnScroll } from '../../components/ui/LoadOnScroll';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { SearchField } from '../../components/ui/SearchField';
import { Segments } from '../../components/ui/Segments';
import { useI18n } from '../../i18n/useI18n';
import { DEFAULT_ACTIVITY_FILTERS, type ActivityFilters } from '../../utils/router';
import { useDebounced } from '../../utils/useDebounced';
import { useSaving } from '../../utils/useSaving';
import { AccountField } from '../accounts/AccountPicker';
import { CategoryFilterField } from '../categories/CategoryFilterField';
import { ActiveFilters } from './ActiveFilters';
import { groupByDay } from './dayGroups';
import { DayHeading } from './DayHeading';
import { downloadEntries } from './downloadEntries';
import { EntryRow } from './EntryRow';
import { OpenedEntry } from './OpenedEntry';
import { useEntriesOnScroll } from './useEntriesOnScroll';

const KINDS = ['expense', 'income', 'transfer', 'exchange', 'debt_in', 'debt_out'] as const;

interface ActivityPageProps {
  filters: ActivityFilters;
  onUpdateFilters: (next: ActivityFilters) => void;
  onOpenDebt: (debtId: number) => void;
  onNewEntry: () => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function ActivityPage({
  filters, onUpdateFilters, onOpenDebt, onNewEntry, refreshTrigger,
}: ActivityPageProps) {
  const { t, language } = useI18n();
  // Notes are private, so the search stays out of the address and the browser history.
  const [noteText, setNoteText] = useState('');
  const noteSearch = useDebounced(noteText.trim());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const exporting = useSaving();
  const [openedEntry, setOpenedEntry] = useState<Transaction | null>(null);

  const query = {
    account: filters.account || undefined,
    category: filters.category || undefined,
    kind: filters.kind || undefined,
    currency: filters.currency || undefined,
    start: filters.start || undefined,
    end: filters.end || undefined,
    note_search: noteSearch || undefined,
  };
  const { source: entries, loadMore, loadingMore } = useEntriesOnScroll(query, refreshTrigger);

  // The search is read as typed, so a file never misses the last letters.
  const exportEntries = () => exporting.save(() => downloadEntries(
    { ...query, note_search: noteText.trim() || undefined }, language, t.activity.exportFailed
  ));

  const change = (changes: Partial<ActivityFilters>) =>
    onUpdateFilters({ ...filters, ...changes });
  const sheetFilterCount =
    [filters.account, filters.category, filters.currency].filter(Boolean).length +
    Number(Boolean(filters.start || filters.end));
  const isFiltered = sheetFilterCount > 0 || Boolean(filters.kind || noteSearch);

  return (
    <>
      <PageHeader
        title={t.activity.title}
        actions={
          <>
            <Button
              variant="outline" icon={Download} busy={exporting.busy}
              disabled={!entries.loading && entries.data?.count === 0}
              onClick={() => void exportEntries()}
            >
              {t.activity.exportCsv}
            </Button>
            <NewEntryButton onClick={onNewEntry} />
          </>
        }
      />

      <ErrorAlert error={exporting.error} />

      <div className="space-y-3">
        <div className="flex gap-2.5">
          <SearchField
            id="activity-note-search" label={t.activity.searchNotes} value={noteText}
            onChange={setNoteText}
          />
          <FilterButton activeCount={sheetFilterCount} onOpen={() => setFiltersOpen(true)} />
        </div>
        <div role="group" aria-label={t.activity.kind} className="penny-pills penny-pills-scroll">
          {(['', ...KINDS] as const).map((kind) => (
            <button
              key={kind || 'all'}
              type="button"
              aria-pressed={filters.kind === kind}
              onClick={() => change({ kind })}
              className="penny-pill"
            >
              {kind ? t.activity.kinds[kind] : t.common.all}
            </button>
          ))}
        </div>
        <ActiveFilters filters={filters} onChange={change} />
      </div>

      <LoadedContent source={entries} rows={8}>
        {(loaded) => loaded.entries.length === 0 ? (
          <EmptyState
            title={isFiltered ? t.activity.noMatchingRows : t.activity.noEntries}
            action={
              isFiltered && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setNoteText('');
                    onUpdateFilters({ ...DEFAULT_ACTIVITY_FILTERS });
                  }}
                >
                  {t.common.resetFilters}
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-5">
            {groupByDay(loaded.entries, loaded.dayTotals).map((day) => (
              <section key={day.date}>
                <DayHeading date={day.date} totals={day.totals} />
                <ul className="penny-rows">
                  {day.entries.map((entry) => (
                    <EntryRow key={entry.id} entry={entry} onOpen={() => setOpenedEntry(entry)} />
                  ))}
                </ul>
              </section>
            ))}
            {loaded.hasMore && (
              <LoadOnScroll
                rowCount={loaded.entries.length} onLoadMore={loadMore}
                busy={loadingMore.busy || entries.loading} error={loadingMore.error}
              />
            )}
          </div>
        )}
      </LoadedContent>

      <OpenedEntry
        entry={openedEntry}
        onClose={() => setOpenedEntry(null)}
        onOpenDebt={onOpenDebt}
        onChanged={entries.reload}
      />

      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        noFilters={{ ...DEFAULT_ACTIVITY_FILTERS, kind: filters.kind }}
        onApply={change}
      >
        {(draft, changeDraft) => (
          <>
            <AccountField
              id="activity-account" emptyChoice="all" value={draft.account}
              onChange={(account) => changeDraft({ account })}
            />
            <CategoryFilterField
              id="activity-category" value={draft.category}
              onChange={(category) => changeDraft({ category })}
            />
            <div>
              <span className="penny-label">{t.common.currency}</span>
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
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
              <FormField
                id="activity-start" type="date" dir="ltr" label={t.activity.startDate}
                max={draft.end || undefined} value={draft.start}
                onValueChange={(start) => changeDraft({ start })}
              />
              <FormField
                id="activity-end" type="date" dir="ltr" label={t.activity.endDate}
                min={draft.start || undefined} value={draft.end}
                onValueChange={(end) => changeDraft({ end })}
              />
            </div>
          </>
        )}
      </FilterSheet>
    </>
  );
}
