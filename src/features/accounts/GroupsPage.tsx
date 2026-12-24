import { useState } from 'react';
import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { accountsApi } from '../../api/endpoints';
import type { AccountGroup } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ConfirmAction, type ConfirmActionProps } from '../../components/ui/ConfirmAction';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { Segments } from '../../components/ui/Segments';
import { loadAllPages } from '../../utils/loadPages';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { joinDetails } from '../../utils/joinDetails';
import { useDebounced } from '../../utils/useDebounced';
import { useLoaded } from '../../utils/useLoaded';
import { accountNamesInGroup } from './accountGroups';
import { ArchiveDialog } from './ArchiveDialog';
import { GroupDialog } from './GroupDialog';

/** Where account groups are added, renamed, archived and restored. */
export function GroupsPage({ onOpenGroup, refreshTrigger }: {
  onOpenGroup: (groupId: number) => void;
  refreshTrigger: number;
}) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const [archived, setArchived] = useState<'false' | 'true'>('false');
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  // A new group is edited as null; undefined means that the dialog is closed.
  const [edited, setEdited] = useState<AccountGroup | null | undefined>();
  const [groupToArchive, setGroupToArchive] = useState<AccountGroup | null>(null);
  const [confirming, setConfirming] = useState<Omit<ConfirmActionProps, 'onClose'> | null>(null);

  const groups = useLoaded(
    () => loadAllPages((page) => accountsApi.listGroups({ archived, search: search || undefined, page })),
    `${archived}/${search}/${refreshTrigger}`
  );
  // Only names the accounts under each group, so the list works without it.
  const accounts = useLoaded(
    () => loadAllPages((page) => accountsApi.listAccounts({ archived: 'all', page })),
    String(refreshTrigger)
  );

  const confirmRestoring = (group: AccountGroup) => setConfirming({
    title: t.accounts.restoreGroupConfirmTitle,
    body: t.accounts.restoreGroupConfirmBody,
    confirmLabel: t.common.restore,
    action: async () => {
      await accountsApi.archiveGroup(group.id, false);
      await groups.reload();
      showNotice(t.notices.restored.group);
    },
  });

  const actionsOf = (group: AccountGroup) =>
    group.archived
      ? [{ label: t.common.restore, icon: ArchiveRestore, onSelect: () => confirmRestoring(group) }]
      : [
          { label: t.common.edit, icon: Pencil, onSelect: () => setEdited(group) },
          { label: t.common.archive, icon: Archive, onSelect: () => setGroupToArchive(group) },
        ];

  const accountsOf = (group: AccountGroup) =>
    accounts.data && (joinDetails(accountNamesInGroup(accounts.data, group)) || t.accounts.emptyGroup);

  return (
    <>
      <PageHeader
        title={t.nav.groups}
        actions={<Button onClick={() => setEdited(null)}>{t.accounts.newGroup}</Button>}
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
            id="group-search" label={t.common.search} value={searchText}
            onChange={setSearchText}
          />
        </div>
      </div>

      <LoadedContent source={groups} rows={6}>
        {(loaded) => loaded.length === 0 ? (
          <EmptyState
            title={search ? t.common.noData : archived === 'true' ? t.accounts.noneArchived : t.accounts.noGroups}
          />
        ) : (
          <ul className="penny-rows">
            {loaded.map((group) => (
              <ListRow
                key={group.id}
                title={group.name}
                detail={accountsOf(group)}
                onOpen={() => onOpenGroup(group.id)}
                actions={<RowActions name={group.name} actions={actionsOf(group)} />}
              />
            ))}
          </ul>
        )}
      </LoadedContent>

      {edited !== undefined && (
        <GroupDialog
          group={edited}
          onClose={() => setEdited(undefined)}
          onSaved={groups.reload}
        />
      )}
      {groupToArchive && (
        <ArchiveDialog
          target={{ type: 'group', group: groupToArchive }}
          onClose={() => setGroupToArchive(null)}
          onArchived={groups.reload}
        />
      )}
      {confirming && <ConfirmAction {...confirming} onClose={() => setConfirming(null)} />}
    </>
  );
}
