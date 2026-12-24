import { accountsApi } from '../../api/endpoints';
import type { DebtPerson } from '../../api/types';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';

interface DeletePersonDialogProps {
  person: DebtPerson;
  onClose: () => void;
  onDeleted: () => void | Promise<void>;
  onShowDebts: () => void;
}

/** Deletes a person, or warns that it is not possible while a debt is unsettled. */
export function DeletePersonDialog({ person, onClose, onDeleted, onShowDebts }: DeletePersonDialogProps) {
  const { t, format } = useI18n();
  const { showNotice } = useNotice();
  if (person.has_unsettled_debt) {
    return (
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onShowDebts}
        title={t.debts.personLockedTitle}
        body={format(t.debts.personLockedBody, { name: person.name })}
        confirmLabel={t.accounts.openDebts}
      />
    );
  }
  return (
    <ConfirmAction
      title={t.debts.deletePersonTitle}
      body={format(
        person.debt_count > 0 ? t.debts.deletePersonSettledBody : t.debts.deletePersonBody,
        { name: person.name }
      )}
      confirmLabel={t.common.delete}
      destructive
      action={async () => {
        await accountsApi.deleteDebtPerson(person.id);
        await onDeleted();
        showNotice(t.notices.deleted.person);
      }}
      onClose={onClose}
    />
  );
}
