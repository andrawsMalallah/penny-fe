import { useState } from 'react';
import { authApi } from '../../api/endpoints';
import { EMPTY_FACTOR_PROOF, FactorCodeField } from '../../components/ui/FactorCodeField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { useI18n } from '../../i18n/useI18n';
import { useSaving } from '../../utils/useSaving';
import { withErrorsInFields } from './withErrorsInFields';

interface PasswordDialogProps {
  twoFactorEnabled: boolean;
  onClose: () => void;
  onSaved: () => void;
}

/** Needs the current password, plus a code when two-factor sign-in is on. */
export function PasswordDialog({ twoFactorEnabled, onClose, onSaved }: PasswordDialogProps) {
  const { t } = useI18n();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatedPassword, setRepeatedPassword] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [factorProof, setFactorProof] = useState(EMPTY_FACTOR_PROOF);
  const saving = useSaving();
  const { fieldErrors } = saving;

  const submit = () => {
    setMismatch(newPassword !== repeatedPassword);
    if (newPassword !== repeatedPassword) return;
    return saving.save(async () => {
      await authApi.changePassword({
        current_password: currentPassword, new_password: newPassword, ...factorProof,
      });
      onSaved();
    });
  };

  return (
    <FormDialog
      title={t.settings.changePassword}
      size="sm"
      saving={withErrorsInFields(saving, ['current_password', 'new_password', 'otp'])}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormField
        id="security-current-password" label={t.settings.currentPassword} type="password"
        autoComplete="current-password" required
        value={currentPassword} onValueChange={setCurrentPassword}
        error={fieldErrors.current_password?.[0]}
      />
      <FormField
        id="security-new-password" label={t.auth.newPassword} type="password"
        autoComplete="new-password" required hint={t.settings.passwordHint}
        value={newPassword} onValueChange={setNewPassword} error={fieldErrors.new_password?.[0]}
      />
      <FormField
        id="security-repeated-password" label={t.auth.confirmPassword} type="password"
        autoComplete="new-password" required
        value={repeatedPassword} onValueChange={setRepeatedPassword}
        error={mismatch ? t.auth.passwordsDoNotMatch : undefined}
      />
      {(twoFactorEnabled || fieldErrors.otp) && (
        <FactorCodeField
          id="security-password-factor" proof={factorProof} onChange={setFactorProof}
          error={fieldErrors.otp?.[0]}
        />
      )}
    </FormDialog>
  );
}
