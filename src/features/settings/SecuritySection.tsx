import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { Notice } from '../../components/ui/Notice';
import { useI18n } from '../../i18n/useI18n';
import { useLoaded } from '../../utils/useLoaded';
import { PasswordDialog } from './PasswordDialog';
import { SettingRow } from './SettingRow';
import { RecoveryCodesDialog, TwoFactorProofDialog, TwoFactorSetupDialog } from './TwoFactorDialogs';

/** The password and signing in with an authenticator app. Secrets and codes stay in memory only. */
export function SecuritySection() {
  const { t, format } = useI18n();
  const status = useLoaded(authApi.getTwoFactorStatus, '');
  const [openDialog, setOpenDialog] = useState<'password' | 'setup' | 'disable' | 'regenerate' | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const closeDialog = () => setOpenDialog(null);
  const showCodes = async (codes: string[]) => {
    setRecoveryCodes(codes);
    await status.reload();
  };

  return (
    <>
      {passwordChanged && <Notice>{t.settings.passwordChanged}</Notice>}
      <dl className="penny-rows mb-6 border-b border-line">
        <SettingRow
          label={t.auth.password} value="••••••••••••" action={t.settings.changePassword}
          onOpen={() => { setPasswordChanged(false); setOpenDialog('password'); }}
        />
      </dl>
      <LoadedContent source={status} rows={1}>
        {({ enabled, recovery_remaining: remaining }) => (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              {enabled
                ? <ShieldCheck className="w-6 h-6 shrink-0 text-accent" aria-hidden="true" />
                : <ShieldAlert className="w-6 h-6 shrink-0 text-muted" aria-hidden="true" />}
              <div className="min-w-0">
                <h2 className="font-semibold">{t.settings.twoFactorTitle}</h2>
                <p className="text-sm text-muted">
                  {enabled
                    ? `${t.settings.twoFactorEnabled} · ${format(t.settings.recoveryRemaining, { count: remaining })}`
                    : t.settings.twoFactorDisabled}
                </p>
                {!enabled && <p className="mt-2 text-sm">{t.settings.twoFactorSignInHint}</p>}
              </div>
            </div>
            {enabled ? (
              <div className="flex flex-wrap gap-2.5">
                <Button variant="outline" onClick={() => setOpenDialog('regenerate')}>
                  {t.settings.regenerateCodes}
                </Button>
                <Button variant="danger-outline" onClick={() => setOpenDialog('disable')}>
                  {t.settings.disableTwoFactor}
                </Button>
              </div>
            ) : (
              <Button onClick={() => setOpenDialog('setup')}>{t.settings.enableTwoFactor}</Button>
            )}
          </div>
        )}
      </LoadedContent>

      {openDialog === 'password' && (
        <PasswordDialog
          twoFactorEnabled={status.data?.enabled ?? false}
          onClose={closeDialog}
          onSaved={() => { setPasswordChanged(true); closeDialog(); }}
        />
      )}
      {openDialog === 'setup' && <TwoFactorSetupDialog onClose={closeDialog} onEnabled={showCodes} />}
      {openDialog === 'disable' && (
        <TwoFactorProofDialog
          title={t.settings.disableTwoFactor}
          destructive
          onClose={closeDialog}
          onProof={async (proof) => {
            await authApi.disableTwoFactor(proof);
            await status.reload();
          }}
        />
      )}
      {openDialog === 'regenerate' && (
        <TwoFactorProofDialog
          title={t.settings.regenerateCodes}
          onClose={closeDialog}
          onProof={async (proof) => showCodes((await authApi.regenerateRecoveryCodes(proof)).recovery_codes)}
        />
      )}
      {recoveryCodes && !openDialog && (
        <RecoveryCodesDialog codes={recoveryCodes} onClose={() => setRecoveryCodes(null)} />
      )}
    </>
  );
}
