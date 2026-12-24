import { useState } from 'react';
import { refreshCsrfToken } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { readPendingEmail, useAuth, writePendingEmail } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import { getDeviceTimezone } from '../../utils/date';
import { Button } from '../../components/ui/Button';
import { EMPTY_FACTOR_PROOF, FactorCodeField } from '../../components/ui/FactorCodeField';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { FormField } from '../../components/ui/FormField';
import { Notice } from '../../components/ui/Notice';
import { SixDigitField } from '../../components/ui/SixDigitField';
import { useSaving } from '../../utils/useSaving';
import { AuthForm, BackToSignIn } from './AuthForm';
import { clearResetStep, readResetStep, rememberCodeAccepted, rememberCodeSent } from './resetStep';

type AuthMode =
  | 'login'
  | 'register'
  | 'verify-email'
  | 'forgot-request'
  | 'forgot-verify'
  | 'forgot-complete';

export function AuthFlow() {
  const { t, language } = useI18n();
  const {
    twoFactorPending,
    backendUnavailable,
    sessionEnded,
    refreshSession,
    setAuthenticatedUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(
    () => readResetStep() ?? (readPendingEmail() ? 'verify-email' : 'login')
  );
  const { busy, error, setError, fieldErrors, save } = useSaving();
  const [notice, setNotice] = useState<string | null>(
    sessionEnded ? t.auth.sessionEnded : null
  );

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [pendingEmail, setPendingEmail] = useState(() => readPendingEmail());
  const [verifyCode, setVerifyCode] = useState('');

  // 2FA login challenge
  const [factorProof, setFactorProof] = useState(EMPTY_FACTOR_PROOF);

  // Password reset
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');

  const clearFeedback = () => {
    setError(null);
    setNotice(null);
  };

  const handleLogin = async () => {
    clearFeedback();
    await save(async () => {
      const res = await authApi.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      await refreshCsrfToken();
      if (res.two_factor_required) {
        setAuthenticatedUser(null, true);
        setFactorProof(EMPTY_FACTOR_PROOF);
        return;
      }
      if (res.user) {
        setAuthenticatedUser(res.user, false);
      } else {
        await refreshSession();
      }
    });
  };

  const handleRegister = async () => {
    clearFeedback();
    await save(async () => {
      const trimmedEmail = regEmail.trim();
      await authApi.register({
        display_name: regName.trim(),
        email: trimmedEmail,
        password: regPassword,
        language,
        timezone: getDeviceTimezone(),
      });
      writePendingEmail(trimmedEmail);
      setPendingEmail(trimmedEmail);
      setVerifyCode('');
      setMode('verify-email');
    });
  };

  const handleVerifyEmail = async () => {
    clearFeedback();
    await save(async () => {
      const res = await authApi.verifyEmail(verifyCode.trim());
      await refreshCsrfToken();
      writePendingEmail('');
      if (res.user) {
        setAuthenticatedUser(res.user, false);
      } else {
        await refreshSession();
      }
    });
  };

  const handleResendCode = async () => {
    clearFeedback();
    await save(async () => {
      await authApi.resendCode();
      setNotice(t.auth.codeResent);
    });
  };

  /** Return to the sign-up form with everything still typed in, to fix one detail. */
  const handleCorrectDetails = () => {
    clearFeedback();
    // After a page refresh only the address is still known.
    setRegEmail(regEmail || pendingEmail);
    writePendingEmail('');
    setPendingEmail('');
    setMode('register');
  };

  const handleTwoFactorSubmit = async () => {
    clearFeedback();
    await save(async () => {
      const res = await authApi.submitTwoFactorLogin({
        otp: factorProof.otp.trim(),
        recovery: factorProof.recovery,
      });
      await refreshCsrfToken();
      if (res.user) {
        setAuthenticatedUser(res.user, false);
      } else {
        await refreshSession();
      }
    });
  };

  const handleCancelTwoFactor = async () => {
    clearFeedback();
    await save(async () => {
      await authApi.cancelTwoFactorLogin();
      await refreshCsrfToken();
      setAuthenticatedUser(null, false);
      setFactorProof(EMPTY_FACTOR_PROOF);
      setMode('login');
    });
  };

  const handleResetRequest = async () => {
    clearFeedback();
    await save(async () => {
      await authApi.requestPasswordReset(resetEmail.trim());
      rememberCodeSent();
      setResetCode('');
      setMode('forgot-verify');
    });
  };

  const handleResetVerify = async () => {
    clearFeedback();
    await save(async () => {
      await authApi.verifyPasswordResetCode(resetCode.trim());
      rememberCodeAccepted();
      setResetPassword('');
      setResetPasswordConfirm('');
      setMode('forgot-complete');
    });
  };

  const handleResetComplete = async () => {
    clearFeedback();
    if (resetPassword !== resetPasswordConfirm) {
      setError(new Error(t.auth.passwordsDoNotMatch));
      return;
    }
    await save(async () => {
      await authApi.completePasswordReset(resetPassword);
      clearResetStep();
      await refreshCsrfToken();
      setNotice(t.auth.resetCompleteSuccess);
      setLoginEmail(resetEmail);
      setLoginPassword('');
      setMode('login');
    });
  };

  const openStep = (step: AuthMode) => {
    clearFeedback();
    setMode(step);
  };
  const shownInField = ['email', 'password', 'display_name'].some((field) => fieldErrors[field]);

  const step = () => {
    if (twoFactorPending) {
      return (
        <AuthForm
          title={t.auth.twoFactorTitle} submitLabel={t.auth.verifyTwoFactor}
          busy={busy} onSubmit={handleTwoFactorSubmit}
          footer={
            <Button variant="quiet" className="-ms-2.5" disabled={busy} onClick={() => void handleCancelTwoFactor()}>
              {t.auth.cancelTwoFactor}
            </Button>
          }
        >
          <FactorCodeField id="two-factor-input" proof={factorProof} onChange={setFactorProof} />
        </AuthForm>
      );
    }
    if (mode === 'login') {
      return (
        <AuthForm
          title={t.auth.signInTitle} submitLabel={t.auth.signIn} busy={busy} onSubmit={handleLogin}
          footer={
            <>
              <span className="text-muted">{t.auth.noAccount}</span>
              <Button variant="quiet" className="-me-2.5" onClick={() => openStep('register')}>
                {t.auth.createAccount}
              </Button>
            </>
          }
        >
          <FormField
            id="login-email" label={t.auth.email} type="email" autoComplete="email" dir="ltr" required
            value={loginEmail} onValueChange={setLoginEmail} error={fieldErrors.email?.[0]}
          />
          <div>
            <FormField
              id="login-password" label={t.auth.password} type="password"
              autoComplete="current-password" required
              value={loginPassword} onValueChange={setLoginPassword} error={fieldErrors.password?.[0]}
            />
            <Button
              variant="quiet" className="-ms-2.5"
              onClick={() => {
                setResetEmail(loginEmail);
                openStep('forgot-request');
              }}
            >
              {t.auth.forgotPassword}
            </Button>
          </div>
        </AuthForm>
      );
    }
    if (mode === 'register') {
      return (
        <AuthForm
          title={t.auth.registerTitle} submitLabel={t.auth.createAccount}
          busy={busy} onSubmit={handleRegister}
          footer={
            <>
              <span className="text-muted">{t.auth.haveAccount}</span>
              <Button variant="quiet" className="-me-2.5" onClick={() => openStep('login')}>
                {t.auth.signIn}
              </Button>
            </>
          }
        >
          <FormField
            id="register-name" label={t.auth.displayName} autoComplete="name" maxLength={100} required
            value={regName} onValueChange={setRegName} error={fieldErrors.display_name?.[0]}
          />
          <FormField
            id="register-email" label={t.auth.email} type="email" autoComplete="email" dir="ltr" required
            value={regEmail} onValueChange={setRegEmail} error={fieldErrors.email?.[0]}
          />
          <FormField
            id="register-password" label={t.auth.password} type="password"
            autoComplete="new-password" required hint={t.settings.passwordHint}
            value={regPassword} onValueChange={setRegPassword} error={fieldErrors.password?.[0]}
          />
        </AuthForm>
      );
    }
    if (mode === 'verify-email') {
      return (
        <AuthForm
          title={t.auth.verifyEmailTitle}
          subtitle={t.auth.verifyEmailSubtitle.replace('{email}', pendingEmail || '—')}
          submitLabel={t.auth.verifySubmit} busy={busy} onSubmit={handleVerifyEmail}
          footer={
            <>
              <Button variant="quiet" className="-ms-2.5" disabled={busy} onClick={() => void handleResendCode()}>
                {t.auth.resendCode}
              </Button>
              <BackToSignIn
                disabled={busy}
                onOpen={() => {
                  writePendingEmail('');
                  setPendingEmail('');
                  openStep('login');
                }}
              />
            </>
          }
        >
          <div>
            <SixDigitField
              id="verify-code" label={t.auth.verifyCode} value={verifyCode} onValueChange={setVerifyCode}
            />
            <Button variant="quiet" className="-ms-2.5" disabled={busy} onClick={handleCorrectDetails}>
              {t.auth.correctDetails}
            </Button>
          </div>
        </AuthForm>
      );
    }
    if (mode === 'forgot-request') {
      return (
        <AuthForm
          title={t.auth.resetTitle} subtitle={t.auth.resetRequestSubtitle}
          submitLabel={t.auth.sendResetCode} busy={busy} onSubmit={handleResetRequest}
          footer={<BackToSignIn disabled={busy} onOpen={() => openStep('login')} />}
        >
          <FormField
            id="reset-email" label={t.auth.email} type="email" autoComplete="email" dir="ltr" required
            value={resetEmail} onValueChange={setResetEmail} error={fieldErrors.email?.[0]}
          />
        </AuthForm>
      );
    }
    if (mode === 'forgot-verify') {
      return (
        <AuthForm
          title={t.auth.resetTitle} subtitle={t.auth.resetVerifySubtitle}
          submitLabel={t.auth.verifySubmit} busy={busy} onSubmit={handleResetVerify}
          footer={
            <Button
              variant="quiet" className="-ms-2.5" disabled={busy}
              onClick={() => {
                clearResetStep();
                openStep('forgot-request');
              }}
            >
              {t.common.back}
            </Button>
          }
        >
          <SixDigitField
            id="reset-code" label={t.auth.verifyCode} value={resetCode} onValueChange={setResetCode}
          />
        </AuthForm>
      );
    }
    return (
      <AuthForm
        title={t.auth.resetNewPasswordTitle} submitLabel={t.common.save}
        busy={busy} onSubmit={handleResetComplete}
        footer={
          <BackToSignIn
            disabled={busy}
            onOpen={() => {
              clearResetStep();
              openStep('login');
            }}
          />
        }
      >
        <FormField
          id="reset-new-password" label={t.auth.newPassword} type="password"
          autoComplete="new-password" required hint={t.settings.passwordHint}
          value={resetPassword} onValueChange={setResetPassword} error={fieldErrors.password?.[0]}
        />
        <FormField
          id="reset-confirm-password" label={t.auth.confirmPassword} type="password"
          autoComplete="new-password" required
          value={resetPasswordConfirm} onValueChange={setResetPasswordConfirm}
        />
      </AuthForm>
    );
  };

  return (
    // On computers both halves share the middle row, so they start on the same line.
    <div className="min-h-dvh grid lg:grid-cols-2 lg:grid-rows-[1fr_auto_1fr] bg-page text-ink">
      <aside className="hidden lg:grid row-span-3 grid-rows-subgrid justify-items-center bg-soft px-5 py-12">
        <div className="row-start-2 w-full max-w-sm">
          <PennyName />
          <p className="mt-7 text-3xl font-bold tracking-tight leading-tight text-balance">
            {t.about.tagline}
          </p>
          <p className="mt-5 text-muted leading-relaxed">{t.about.introduction}</p>
        </div>
      </aside>
      <main className="flex justify-center px-5 pt-16 pb-6 sm:items-center sm:pt-28 sm:pb-12 lg:pt-12 lg:grid lg:row-span-3 lg:grid-rows-subgrid lg:items-start lg:justify-stretch lg:justify-items-center">
        <div className="w-full max-w-sm space-y-6 lg:row-start-2">
          <div className="mb-10 lg:hidden"><PennyName /></div>
          {backendUnavailable && (
            <ErrorAlert
              error={new Error(t.common.serviceUnavailable)}
              onRetry={() => void refreshSession()}
            />
          )}
          {notice && <Notice>{notice}</Notice>}
          {!shownInField && <ErrorAlert error={error} />}
          {step()}
        </div>
      </main>
    </div>
  );
}

function PennyName() {
  const { t } = useI18n();
  return (
    <p className="flex items-center gap-3 text-xl font-bold tracking-tight">
      {/* On computers as tall as the form's title, which is on the same line. */}
      <img src="/penny-mark.svg" alt="" className="w-10 h-10 rounded-xl lg:w-8 lg:h-8 lg:rounded-lg" />
      {t.appName}
    </p>
  );
}
