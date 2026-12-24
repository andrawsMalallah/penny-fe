import { useState } from 'react';
import { clearCsrfToken } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { EMPTY_FACTOR_PROOF, FactorCodeField } from '../../components/ui/FactorCodeField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { SixDigitField } from '../../components/ui/SixDigitField';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import { useSaving } from '../../utils/useSaving';

interface AccountDeletionDialogProps {
  twoFactorEnabled: boolean;
  onClose: () => void;
}

/** Proves who is asking, then deletes the account with the code sent by email. */
export function AccountDeletionDialog({ twoFactorEnabled, onClose }: AccountDeletionDialogProps) {
  const { t } = useI18n();
  const { setAuthenticatedUser } = useAuth();
  const [codeSent, setCodeSent] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [factorProof, setFactorProof] = useState(EMPTY_FACTOR_PROOF);
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const saving = useSaving();
  const { fieldErrors, save } = saving;

  if (codeSent) {
    return (
      <FormDialog
        title={t.settings.deleteAccountTitle}
        subtitle={t.settings.deletionCodeSent}
        size="sm"
        saving={saving}
        submitLabel={t.settings.confirmDeleteAccount}
        destructive
        onClose={onClose}
        onSubmit={() => save(async () => {
          await authApi.confirmAccountDeletion(code);
          clearCsrfToken();
          setAuthenticatedUser(null);
        })}
      >
        <SixDigitField
          id="account-deletion-code" label={t.settings.deletionEmailCode}
          value={code} onValueChange={setCode}
        />
        <label className="flex items-start gap-3 min-h-[44px]">
          <input
            type="checkbox" required checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-danger"
          />
          <span>{t.settings.deletionFinalConfirmation}</span>
        </label>
      </FormDialog>
    );
  }

  const isShownInField = fieldErrors.current_password || fieldErrors.otp;
  return (
    <FormDialog
      title={t.settings.deleteAccountTitle}
      size="sm"
      saving={isShownInField ? { ...saving, error: null } : saving}
      submitLabel={t.settings.requestDeletionCode}
      onClose={onClose}
      onSubmit={() => save(async () => {
        await authApi.requestAccountDeletion({ current_password: currentPassword, ...factorProof });
        setCurrentPassword('');
        setCodeSent(true);
      })}
    >
      <FormField
        id="account-deletion-password" label={t.settings.currentPassword} type="password"
        autoComplete="current-password" required
        value={currentPassword} onValueChange={setCurrentPassword}
        error={fieldErrors.current_password?.[0]}
      />
      {(twoFactorEnabled || fieldErrors.otp) && (
        <FactorCodeField
          id="account-deletion-factor" proof={factorProof} onChange={setFactorProof}
          error={fieldErrors.otp?.[0]}
        />
      )}
    </FormDialog>
  );
}
