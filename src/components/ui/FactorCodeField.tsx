import type { FactorProof } from '../../api/types';
import { useI18n } from '../../i18n/useI18n';
import { Button } from './Button';
import { FormField } from './FormField';

export const EMPTY_FACTOR_PROOF: FactorProof = { otp: '', recovery: false };

interface FactorCodeFieldProps {
  id: string;
  proof: FactorProof;
  onChange: (proof: FactorProof) => void;
  error?: string;
}

/** Asks for the authenticator code, or for a recovery code when the authenticator is lost. */
export function FactorCodeField({ id, proof, onChange, error }: FactorCodeFieldProps) {
  const { t } = useI18n();
  return (
    <div>
      <FormField
        id={id}
        label={proof.recovery ? t.auth.recoveryCode : t.auth.otpCode}
        value={proof.otp}
        onValueChange={(otp) => onChange({ ...proof, otp })}
        error={error}
        inputMode={proof.recovery ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        maxLength={32}
        dir="ltr"
        className="tabular-nums"
        required
      />
      <Button
        variant="quiet"
        className="-ms-2.5"
        onClick={() => onChange({ otp: '', recovery: !proof.recovery })}
      >
        {proof.recovery ? t.auth.useOtpCode : t.auth.useRecoveryCode}
      </Button>
    </div>
  );
}
