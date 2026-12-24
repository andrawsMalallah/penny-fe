import React, { useState } from 'react';
import { authApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { EMPTY_FACTOR_PROOF, FactorCodeField } from '../../components/ui/FactorCodeField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { Notice } from '../../components/ui/Notice';
import { SixDigitField } from '../../components/ui/SixDigitField';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import { useLoaded } from '../../utils/useLoaded';
import { useSaving } from '../../utils/useSaving';
import { SettingRow } from './SettingRow';
import { useTwoFactorEnabled } from './useTwoFactorEnabled';
import { withErrorsInFields } from './withErrorsInFields';

interface DialogProps {
  onClose: () => void;
  onSaved: (notice: string) => void;
}

function NameDialog({ onClose, onSaved }: DialogProps) {
  const { t } = useI18n();
  const { user, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const saving = useSaving();
  return (
    <FormDialog
      title={t.settings.changeName}
      size="sm"
      saving={withErrorsInFields(saving, ['display_name'])}
      onClose={onClose}
      onSubmit={() => saving.save(async () => {
        updateProfile(await authApi.changeName(displayName));
        onSaved(t.settings.nameChanged);
      })}
    >
      <FormField
        id="profile-name" label={t.auth.displayName} autoComplete="name" maxLength={100} required
        value={displayName} onValueChange={setDisplayName}
        error={saving.fieldErrors.display_name?.[0]}
      />
    </FormDialog>
  );
}

interface EmailDialogProps extends DialogProps {
  twoFactorEnabled: boolean;
  pendingEmail: string | null;
  onPendingEmailChange: (email: string | null) => void;
}

function EmailDialog({
  pendingEmail, onPendingEmailChange, twoFactorEnabled, onClose, onSaved,
}: EmailDialogProps) {
  const { t, format } = useI18n();
  const { updateProfile } = useAuth();
  const [enteringCode, setEnteringCode] = useState(Boolean(pendingEmail));
  const [newEmail, setNewEmail] = useState(pendingEmail ?? '');
  // Kept only while this dialog is open, so a mistyped address is quick to correct.
  const [currentPassword, setCurrentPassword] = useState('');
  const [factorProof, setFactorProof] = useState(EMPTY_FACTOR_PROOF);
  const [code, setCode] = useState('');
  const saving = useSaving();
  const { busy, error, setError, fieldErrors, save } = saving;

  const sendCode = () => save(async () => {
    const response = await authApi.requestEmailChange({
      email: newEmail.trim(), current_password: currentPassword, ...factorProof,
    });
    // Each authenticator code works once, so correcting the address needs a new one.
    setFactorProof(EMPTY_FACTOR_PROOF);
    onPendingEmailChange(response.pending_email);
    setNewEmail(response.pending_email);
    setCode('');
    setEnteringCode(true);
  });

  const confirmCode = (event: React.FormEvent) => {
    event.preventDefault();
    void save(async () => {
      updateProfile(await authApi.confirmEmailChange(code));
      onPendingEmailChange(null);
      onSaved(t.settings.emailChanged);
    });
  };

  const keepCurrentEmail = () => void save(async () => {
    await authApi.cancelEmailChange();
    onPendingEmailChange(null);
    onClose();
  });

  if (enteringCode) {
    return (
      <Modal
        open
        onClose={busy ? () => {} : onClose}
        title={t.settings.confirmNewEmail}
        subtitle={format(t.settings.emailCodeSent, { email: newEmail })}
        size="sm"
        footer={
          <>
            <Button type="submit" form="profile-email-code-form" busy={busy}>{t.common.confirm}</Button>
            {/* Closing keeps the change waiting, so this must not say "Cancel". */}
            <Button variant="outline" disabled={busy} onClick={onClose}>{t.common.close}</Button>
          </>
        }
      >
        <ErrorAlert error={error} />
        <form id="profile-email-code-form" onSubmit={confirmCode} className="space-y-3">
          <SixDigitField
            id="profile-email-code" label={t.auth.verifyCode} value={code} onValueChange={setCode}
          />
          <div className="flex flex-col items-start -ms-2.5">
            <Button
              variant="quiet" disabled={busy}
              onClick={() => { setError(null); setEnteringCode(false); }}
            >
              {t.settings.wrongEmailOrNewCode}
            </Button>
            <Button variant="quiet" disabled={busy} onClick={keepCurrentEmail}>
              {t.settings.keepCurrentEmail}
            </Button>
          </div>
        </form>
      </Modal>
    );
  }

  return (
    <FormDialog
      title={t.settings.changeEmail}
      subtitle={t.settings.changeEmailHint}
      size="sm"
      saving={withErrorsInFields(saving, ['email', 'current_password', 'otp'])}
      submitLabel={t.settings.sendCode}
      onClose={onClose}
      onSubmit={sendCode}
    >
      <FormField
        id="profile-new-email" label={t.settings.newEmail} type="email" autoComplete="email"
        dir="ltr" required value={newEmail} onValueChange={setNewEmail}
        error={fieldErrors.email?.[0]}
      />
      <FormField
        id="profile-email-password" label={t.settings.currentPassword} type="password"
        autoComplete="current-password" required
        value={currentPassword} onValueChange={setCurrentPassword}
        error={fieldErrors.current_password?.[0]}
      />
      {(twoFactorEnabled || fieldErrors.otp) && (
        <FactorCodeField
          id="profile-email-factor" proof={factorProof} onChange={setFactorProof}
          error={fieldErrors.otp?.[0]}
        />
      )}
    </FormDialog>
  );
}

/** The name and email, each changed on its own. */
export function ProfileSection() {
  const { t, format } = useI18n();
  const { user } = useAuth();
  const twoFactorEnabled = useTwoFactorEnabled();
  const [openDialog, setOpenDialog] = useState<'name' | 'email' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Without this answer the user can still start the change again.
  const loadedPendingEmail = useLoaded(authApi.getPendingEmail, '').data?.pending_email ?? null;
  const [changedPendingEmail, setChangedPendingEmail] = useState<string | null>();
  const pendingEmail = changedPendingEmail === undefined ? loadedPendingEmail : changedPendingEmail;

  const closeDialog = () => setOpenDialog(null);
  const showSaved = (message: string) => {
    setNotice(message);
    closeDialog();
  };

  const rows = [
    {
      dialog: 'name', label: t.auth.displayName, value: user?.display_name,
      action: t.settings.changeName, showsAction: false, note: null,
    },
    {
      dialog: 'email', label: t.auth.email, value: user?.email,
      action: pendingEmail ? t.settings.enterEmailCode : t.settings.changeEmail,
      showsAction: Boolean(pendingEmail),
      note: pendingEmail && format(t.settings.emailWaiting, { email: pendingEmail }),
    },
  ] as const;

  return (
    <>
      {notice && <Notice>{notice}</Notice>}
      <dl className="penny-rows">
        {rows.map((row) => (
          <SettingRow
            key={row.dialog} label={row.label} value={row.value} note={row.note}
            action={row.action} showsAction={row.showsAction}
            onOpen={() => { setNotice(null); setOpenDialog(row.dialog); }}
          />
        ))}
      </dl>

      {openDialog === 'name' && <NameDialog onClose={closeDialog} onSaved={showSaved} />}
      {openDialog === 'email' && (
        <EmailDialog
          pendingEmail={pendingEmail}
          onPendingEmailChange={setChangedPendingEmail}
          twoFactorEnabled={twoFactorEnabled}
          onClose={closeDialog}
          onSaved={showSaved}
        />
      )}
    </>
  );
}
