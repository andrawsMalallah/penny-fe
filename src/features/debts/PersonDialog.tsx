import { useState } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { DebtPerson } from '../../api/types';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { useSaving } from '../../utils/useSaving';

interface PersonDialogProps {
  /** The person to rename, or null to add someone new. */
  person: DebtPerson | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

/** Adds a person, or corrects a name everywhere it is shown without changing their debts. */
export function PersonDialog({ person, onClose, onSaved }: PersonDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const [name, setName] = useState(person?.name ?? '');
  const saving = useSaving();
  return (
    <FormDialog
      title={person ? t.debts.renamePerson : t.debts.addPerson}
      size="sm"
      saving={saving}
      onClose={onClose}
      onSubmit={() => saving.save(async () => {
        if (person) await accountsApi.renameDebtPerson(person.id, name);
        else await accountsApi.addDebtPerson(name);
        await onSaved();
        onClose();
        showNotice(person ? t.notices.saved : t.notices.added.person);
      })}
    >
      <FormField
        id="person-name" label={t.debts.personName} required maxLength={100}
        value={name} onValueChange={setName} error={saving.fieldErrors.name?.[0]}
      />
    </FormDialog>
  );
}
