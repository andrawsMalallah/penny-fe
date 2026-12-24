import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { accountsApi } from '../../api/endpoints';
import type { DebtPerson } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { EmptyState } from '../../components/ui/PageHeader';
import { RowActions } from '../../components/ui/RowActions';
import { SearchField } from '../../components/ui/SearchField';
import { useI18n } from '../../i18n/useI18n';
import { useDebounced } from '../../utils/useDebounced';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';
import { DeletePersonDialog } from './DeletePersonDialog';
import { PersonDialog } from './PersonDialog';

interface PeopleListProps {
  onShowDebts: (person: DebtPerson) => void;
  onDeleted: (person: DebtPerson) => void;
  refreshTrigger: number;
}

/** Everyone the user lends to or borrows from. */
export function PeopleList({ onShowDebts, onDeleted, refreshTrigger }: PeopleListProps) {
  const { t } = useI18n();
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  // Someone new is edited as null; undefined means that the dialog is closed.
  const [edited, setEdited] = useState<DebtPerson | null | undefined>();
  const [toDelete, setToDelete] = useState<DebtPerson | null>(null);
  const people = useLoaded(
    () => loadAllPages((page) => accountsApi.listDebtPeople({ search: search || undefined, page })),
    `${search}/${refreshTrigger}`
  );

  return (
    <>
      <div className="flex gap-2.5 max-w-xl">
        <SearchField
          id="people-search" label={t.common.search} value={searchText}
          onChange={setSearchText}
        />
        <Button variant="outline" className="shrink-0" onClick={() => setEdited(null)}>
          {t.debts.addPerson}
        </Button>
      </div>
      <LoadedContent source={people}>
        {(loaded) => loaded.length === 0 ? (
          <EmptyState title={search ? t.common.noData : t.debts.noPeople} />
        ) : (
          <ul className="penny-rows">
            {loaded.map((person) => (
              <ListRow
                key={person.id}
                title={person.name}
                detail={person.debt_count === 0 ? t.debts.noDebts : undefined}
                actions={
                  <>
                    {person.debt_count > 0 && (
                      <Button
                        variant="quiet" aria-label={`${t.debts.tabDebts}: ${person.name}`}
                        onClick={() => onShowDebts(person)}
                      >
                        {t.debts.tabDebts}
                      </Button>
                    )}
                    <RowActions
                      name={person.name}
                      actions={[
                        { label: t.debts.renamePerson, icon: Pencil, onSelect: () => setEdited(person) },
                        { label: t.common.delete, icon: Trash2, onSelect: () => setToDelete(person) },
                      ]}
                    />
                  </>
                }
              />
            ))}
          </ul>
        )}
      </LoadedContent>

      {edited !== undefined && (
        <PersonDialog person={edited} onClose={() => setEdited(undefined)} onSaved={people.reload} />
      )}
      {toDelete && (
        <DeletePersonDialog
          person={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={async () => { onDeleted(toDelete); await people.reload(); }}
          onShowDebts={() => { setToDelete(null); onShowDebts(toDelete); }}
        />
      )}
    </>
  );
}
