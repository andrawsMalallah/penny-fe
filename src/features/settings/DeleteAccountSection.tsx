import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { useI18n } from '../../i18n/useI18n';
import { AccountDeletionDialog } from './AccountDeletionDialog';
import { useTwoFactorEnabled } from './useTwoFactorEnabled';

export function DeleteAccountSection() {
  const { t } = useI18n();
  const twoFactorEnabled = useTwoFactorEnabled();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <div className="space-y-2">
        <p>{t.settings.deletionDataHint}</p>
        <p className="font-semibold text-danger">{t.settings.deletionIrreversibleHint}</p>
      </div>
      <Button variant="danger-outline" onClick={() => setDeleting(true)}>
        {t.settings.deleteAccountTitle}
      </Button>
      {deleting && (
        <AccountDeletionDialog twoFactorEnabled={twoFactorEnabled} onClose={() => setDeleting(false)} />
      )}
    </>
  );
}
