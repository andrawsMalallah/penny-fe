import { useState } from 'react';
import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { accountsApi } from '../../api/endpoints';
import type { ExpenseCategory } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ConfirmAction, type ConfirmActionProps } from '../../components/ui/ConfirmAction';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { Segments } from '../../components/ui/Segments';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { useDebounced } from '../../utils/useDebounced';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { useSaving } from '../../utils/useSaving';
import { ArchiveDialog } from '../accounts/ArchiveDialog';
import { CategoryDialog } from './CategoryDialog';
import { CategoryMark } from './CategoryMark';

export function CategoriesPage({ refreshTrigger }: { refreshTrigger: number }) {
  const { t, categoryLabel } = useI18n();
  const { showNotice } = useNotice();
  const [archived, setArchived] = useState<'false' | 'true'>('false');
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  // A new category is edited as null; undefined means that the dialog is closed.
  const [edited, setEdited] = useState<ExpenseCategory | null | undefined>();
  const [toArchive, setToArchive] = useState<ExpenseCategory | null>(null);
  const [confirming, setConfirming] = useState<Omit<ConfirmActionProps, 'onClose'> | null>(null);

  const categories = useLoaded(async () => {
    const rows = await loadAllPages((page) =>
      accountsApi.listCategories({ archived, search: search || undefined, page }));
    // Archived categories count too: only someone with none at all is offered the standard ones.
    const hasNone = rows.length === 0 && archived === 'false' && !search
      && (await accountsApi.listCategories({ archived: 'all' })).count === 0;
    return { rows, hasNone };
  }, `${archived}/${search}/${refreshTrigger}`);

  const adding = useSaving();
  const addStandardCategories = () => adding.save(async () => {
    await accountsApi.initializeCategories();
    await categories.reload();
    showNotice(t.notices.added.categories);
  });

  const confirmRestoring = (category: ExpenseCategory) => setConfirming({
    title: t.accounts.restoreCategoryConfirmTitle,
    body: t.accounts.restoreCategoryConfirmBody,
    confirmLabel: t.common.restore,
    action: async () => {
      await accountsApi.archiveCategory(category.id, false);
      await categories.reload();
      showNotice(t.notices.restored.category);
    },
  });

  const actionsOf = (category: ExpenseCategory) =>
    category.archived
      ? [{ label: t.common.restore, icon: ArchiveRestore, onSelect: () => confirmRestoring(category) }]
      : [
          { label: t.common.edit, icon: Pencil, onSelect: () => setEdited(category) },
          { label: t.common.archive, icon: Archive, onSelect: () => setToArchive(category) },
        ];

  return (
    <>
      <PageHeader
        title={t.nav.categories}
        actions={<Button onClick={() => setEdited(null)}>{t.accounts.newCategory}</Button>}
      />
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <Segments
          forPage
          label={t.common.status}
          options={[
            { value: 'false', label: t.common.active },
            { value: 'true', label: t.common.archived },
          ]}
          value={archived}
          onChange={setArchived}
        />
        <div className="flex lg:flex-1 lg:max-w-md">
          <SearchField
            id="category-search" label={t.common.search} value={searchText}
            onChange={setSearchText}
          />
        </div>
      </div>

      <LoadedContent source={categories} rows={6}>
        {(loaded) => loaded.rows.length === 0 ? (
          <>
            <ErrorAlert error={adding.error} />
            <EmptyState
              title={search ? t.common.noData : archived === 'true' ? t.accounts.noneArchived : t.accounts.noCategories}
              action={loaded.hasNone && (
                <Button variant="outline" busy={adding.busy} onClick={() => void addStandardCategories()}>
                  {t.accounts.addStandardCategories}
                </Button>
              )}
            />
          </>
        ) : (
          <ul className="penny-rows">
            {loaded.rows.map((category) => {
              const name = categoryLabel(category);
              return (
                <ListRow
                  key={category.id}
                  mark={<CategoryMark icon={category.icon} name={name} />}
                  title={name}
                  onOpen={category.archived ? undefined : () => setEdited(category)}
                  actions={<RowActions name={name} actions={actionsOf(category)} />}
                />
              );
            })}
          </ul>
        )}
      </LoadedContent>

      {edited !== undefined && (
        <CategoryDialog
          category={edited}
          onClose={() => setEdited(undefined)}
          onSaved={categories.reload}
        />
      )}
      {toArchive && (
        <ArchiveDialog
          target={{ type: 'category', category: toArchive }}
          onClose={() => setToArchive(null)}
          onArchived={categories.reload}
        />
      )}
      {confirming && <ConfirmAction {...confirming} onClose={() => setConfirming(null)} />}
    </>
  );
}
