import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import type { FactorProof, TwoFactorSetupPayload } from '../../api/types';
import { Button, IconButton } from '../../components/ui/Button';
import { EMPTY_FACTOR_PROOF, FactorCodeField } from '../../components/ui/FactorCodeField';
import { FormDialog } from '../../components/ui/FormDialog';
import { FormField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { SixDigitField } from '../../components/ui/SixDigitField';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../../utils/useCopy';
import { useSaving } from '../../utils/useSaving';

/** Only an image may come out of the server's QR code, never markup placed in the page. */
function safeQrSource(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.startsWith('<svg')) return `data:image/svg+xml;utf8,${encodeURIComponent(trimmed)}`;
  return null;
}

interface TwoFactorSetupDialogProps {
  onClose: () => void;
  onEnabled: (recoveryCodes: string[]) => Promise<void>;
}

/** Asks for the password, then shows the QR code and checks a first code from the app. */
export function TwoFactorSetupDialog({ onClose, onEnabled }: TwoFactorSetupDialogProps) {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [setup, setSetup] = useState<TwoFactorSetupPayload | null>(null);
  const [code, setCode] = useState('');
  const { copied, copy } = useCopy();
  const saving = useSaving();
  const qrSource = setup ? safeQrSource(setup.qr_code) : null;

  if (!setup) {
    return (
      <FormDialog
        title={t.settings.enableTwoFactor}
        size="sm"
        saving={saving}
        submitLabel={t.common.next}
        onClose={onClose}
        onSubmit={() => saving.save(async () => {
          setSetup(await authApi.startTwoFactorSetup(password));
          setPassword('');
        })}
      >
        <FormField
          id="two-factor-password" label={t.settings.currentPassword} type="password"
          autoComplete="current-password" required value={password} onValueChange={setPassword}
        />
      </FormDialog>
    );
  }

  const cancelSetup = () => {
    // An unfinished setup also expires on the server, so a lost request does not matter.
    void authApi.cancelTwoFactorSetup().catch(() => undefined);
    onClose();
  };
  return (
    <FormDialog
      title={t.settings.enableTwoFactor}
      subtitle={t.settings.setupStep2Hint}
      saving={saving}
      submitLabel={t.settings.verifyAndEnable}
      onClose={cancelSetup}
      onSubmit={() => saving.save(async () => {
        const { recovery_codes: recoveryCodes } = await authApi.enableTwoFactor(code);
        onClose();
        await onEnabled(recoveryCodes);
      })}
    >
      {qrSource && (
        // Scanners need dark marks on white, in dark mode too.
        <div className="w-fit mx-auto rounded-xl bg-white p-3">
          <img src={qrSource} alt={t.settings.qrCode} className="w-44 h-44 object-contain" />
        </div>
      )}
      <div>
        <div className="flex items-center gap-1">
          <p className="penny-label mb-0">{t.settings.manualSecret}</p>
          <IconButton
            icon={copied ? Check : Copy} label={copied ? t.settings.codesCopied : t.settings.copyKey}
            onClick={() => void copy(setup.secret)}
          />
          <span role="status" className="sr-only">{copied && t.settings.codesCopied}</span>
        </div>
        <code dir="ltr" className="block rounded-xl bg-track px-3.5 py-3 text-sm break-all select-all">
          {setup.secret}
        </code>
      </div>
      <SixDigitField id="two-factor-code" label={t.auth.otpCode} value={code} onValueChange={setCode} />
    </FormDialog>
  );
}

interface TwoFactorProofDialogProps {
  title: string;
  destructive?: boolean;
  onProof: (proof: FactorProof & { password: string }) => Promise<void>;
  onClose: () => void;
}

/** Asks for the password and a code before two-factor sign-in changes. */
export function TwoFactorProofDialog({ title, destructive, onProof, onClose }: TwoFactorProofDialogProps) {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [factorProof, setFactorProof] = useState(EMPTY_FACTOR_PROOF);
  const saving = useSaving();
  return (
    <FormDialog
      title={title}
      size="sm"
      saving={saving}
      submitLabel={t.common.confirm}
      destructive={destructive}
      onClose={onClose}
      onSubmit={() => saving.save(async () => {
        await onProof({ password, ...factorProof });
        onClose();
      })}
    >
      <FormField
        id="two-factor-proof-password" label={t.settings.currentPassword} type="password"
        autoComplete="current-password" required value={password} onValueChange={setPassword}
      />
      <FactorCodeField id="two-factor-proof-code" proof={factorProof} onChange={setFactorProof} />
    </FormDialog>
  );
}

/** The only time the recovery codes are shown. */
export function RecoveryCodesDialog({ codes, onClose }: { codes: string[]; onClose: () => void }) {
  const { t } = useI18n();
  const { copied, copy } = useCopy();
  return (
    <Modal
      open
      onClose={onClose}
      title={t.settings.saveRecoveryTitle}
      size="sm"
      footer={
        <>
          <Button onClick={onClose}>{t.settings.doneSaved}</Button>
          <Button variant="outline" icon={copied ? Check : Copy} onClick={() => void copy(codes.join('\n'))}>
            {copied ? t.settings.codesCopied : t.settings.copyCodes}
          </Button>
        </>
      }
    >
      <p className="rounded-xl border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn">
        {t.settings.saveRecoveryWarning}
      </p>
      <ul dir="ltr" className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-track p-3.5 text-center tabular-nums select-text">
        {codes.map((code) => <li key={code} className="select-all">{code}</li>)}
      </ul>
    </Modal>
  );
}
