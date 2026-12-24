import { useState } from 'react';
import { accountsApi } from '../../api/endpoints';
import type { AccountGroup } from '../../api/types';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { useSaving } from '../../utils/useSaving';

interface GroupDialogProps {
  /** The group to rename, or null for a new one. */
  group: AccountGroup | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export function GroupDialog({ group, onClose, onSaved }: GroupDialogProps) {
  const { t } = useI18n();
  const { showNotice } = useNotice();
  const saving = useSaving();
  const [name, setName] = useState(group?.name ?? '');
  return (
    <FormDialog
      title={group ? t.accounts.editGroup : t.accounts.newGroup}
      size="sm"
      saving={saving}
      onClose={onClose}
      onSubmit={() => saving.save(async () => {
        if (group) await accountsApi.updateGroup(group.id, name.trim());
        else await accountsApi.createGroup(name.trim());
        await onSaved();
        onClose();
        showNotice(group ? t.notices.saved : t.notices.added.group);
      })}
    >
      <FormField
        id="group-name" label={t.accounts.groupName} required maxLength={100}
        value={name} onValueChange={setName} error={saving.fieldErrors.name?.[0]}
      />
    </FormDialog>
  );
}
