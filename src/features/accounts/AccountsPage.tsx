import { useState } from 'react';
import { Archive, ArchiveRestore, Pencil } from 'lucide-react';
import { accountsApi } from '../../api/endpoints';
import type { Account } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ConfirmAction, type ConfirmActionProps } from '../../components/ui/ConfirmAction';
import { FilterChips } from '../../components/ui/FilterChips';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState, PageHeader } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { Segments } from '../../components/ui/Segments';
import { loadAllPages } from '../../utils/loadPages';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDate } from '../../utils/date';
import { useLoaded } from '../../utils/useLoaded';
import { AccountDialog } from './AccountDialog';
import { AccountRow } from './AccountRow';
import { accountsByGroup } from './accountGroups';
import { ArchiveDialog } from './ArchiveDialog';

interface AccountsPageProps {
  /** Shows only this group's accounts. */
  groupId?: number;
  onShowAllGroups: () => void;
  onOpenAccount: (accountId: number) => void;
  /** Changes when an entry is saved from the New Entry button, so the page loads again. */
  refreshTrigger: number;
}

export function AccountsPage({
  groupId, onShowAllGroups, onOpenAccount, refreshTrigger,
}: AccountsPageProps) {
  const { t, language, format } = useI18n();
  const { showNotice } = useNotice();
  const [chosenStatus, setChosenStatus] = useState<'active' | 'archived' | null>(null);
  const [search, setSearch] = useState('');
  // A new account is edited as null; undefined means that the dialog is closed.
  const [editedAccount, setEditedAccount] = useState<Account | null | undefined>();
  const [accountToArchive, setAccountToArchive] = useState<Account | null>(null);
  const [confirming, setConfirming] = useState<Omit<ConfirmActionProps, 'onClose'> | null>(null);

  // Everything is needed at once, because a group's accounts can be spread over the pages.
  const setup = useLoaded(async () => {
    const [accounts, groups] = await Promise.all([
      loadAllPages((page) => accountsApi.listAccounts({ archived: 'all', page })),
      loadAllPages((page) => accountsApi.listGroups({ archived: 'all', page })),
    ]);
    return { accounts, groups };
  }, String(refreshTrigger));
  const openedGroup = setup.data?.groups.find((group) => group.id === groupId);
  // An archived group only holds archived accounts, so it opens on those.
  const shown = chosenStatus ?? (openedGroup?.archived ? 'archived' : 'active');

  const confirmRestoringAccount = (account: Account) => setConfirming({
    title: t.accounts.restoreAccountConfirmTitle,
    body: account.group_archived
      ? `${t.accounts.restoreAccountConfirmBody} ${format(t.accounts.restoreAccountWithGroup, {
          group: account.group_name ?? '',
        })}`
      : t.accounts.restoreAccountConfirmBody,
    confirmLabel: t.common.restore,
    action: async () => {
      await accountsApi.archiveAccount(account.id, false);
      await setup.reload();
      showNotice(t.notices.restored.account);
    },
  });

  const accountActions = (account: Account) =>
    account.archived
      ? [{
          label: t.common.restore, icon: ArchiveRestore,
          onSelect: () => confirmRestoringAccount(account),
        }]
      : [
          { label: t.common.edit, icon: Pencil, onSelect: () => setEditedAccount(account) },
          { label: t.common.archive, icon: Archive, onSelect: () => setAccountToArchive(account) },
        ];

  return (
    <>
      <PageHeader
        title={t.nav.accounts}
        actions={<Button onClick={() => setEditedAccount(null)}>{t.accounts.newAccount}</Button>}
      />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <Segments
          forPage
          label={t.common.status}
          options={[
            { value: 'active', label: t.common.active },
            { value: 'archived', label: t.common.archived },
          ]}
          value={shown}
          onChange={setChosenStatus}
        />
        <div className="flex lg:flex-1 lg:max-w-md">
          <SearchField
            id="account-search" label={t.common.search} value={search} onChange={setSearch}
          />
        </div>
      </div>

      {openedGroup && (
        <FilterChips
          chips={[{ key: 'group', label: openedGroup.name, onRemove: onShowAllGroups }]}
        />
      )}

      <LoadedContent source={setup} rows={6}>
        {({ accounts, groups }) => {
          const sections = accountsByGroup(
            openedGroup ? accounts.filter((account) => account.group === openedGroup.id) : accounts,
            groups, shown === 'archived', search
          );
          const emptyTitle = search.trim()
            ? t.common.noData
            : shown === 'archived'
              ? t.accounts.noneArchived
              : openedGroup ? t.accounts.emptyGroup : t.overview.noAccountsYet;
          return (
            <div className="space-y-6">
              {sections.length === 0 && <EmptyState title={emptyTitle} />}
              {sections.map(({ group, accounts: grouped }) => (
                <section key={group?.id ?? 'ungrouped'}>
                  {/* The chip above already names a group that was opened. */}
                  {!openedGroup && (group || sections.length > 1) && (
                    <h2 className="penny-group-heading">{group?.name ?? t.analytics.ungrouped}</h2>
                  )}
                  <ul className="penny-rows">
                    {grouped.map((account) => (
                      <AccountRow
                        key={account.id}
                        account={account}
                        detail={format(t.accounts.openingRecorded, {
                          date: formatDisplayDate(account.opening.effective_date, language),
                        })}
                        onOpen={() => onOpenAccount(account.id)}
                        actions={<RowActions name={account.name} actions={accountActions(account)} />}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          );
        }}
      </LoadedContent>

      {editedAccount !== undefined && (
        <AccountDialog
          account={editedAccount}
          onClose={() => setEditedAccount(undefined)}
          onSaved={setup.reload}
        />
      )}
      {accountToArchive && (
        <ArchiveDialog
          target={{ type: 'account', account: accountToArchive }}
          onClose={() => setAccountToArchive(null)}
          onArchived={setup.reload}
          onMoneyMoved={setup.reload}
        />
      )}
      {confirming && <ConfirmAction {...confirming} onClose={() => setConfirming(null)} />}
    </>
  );
}
