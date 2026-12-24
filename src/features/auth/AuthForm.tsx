import React from 'react';
import { Button } from '../../components/ui/Button';
import { useI18n } from '../../i18n/useI18n';

interface AuthFormProps {
  title: string;
  subtitle?: React.ReactNode;
  submitLabel: string;
  busy: boolean;
  onSubmit: () => Promise<void>;
  /** Links to the other steps, below the button. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** One step of signing in, signing up or resetting a password. */
export function AuthForm({ title, subtitle, submitLabel, busy, onSubmit, footer, children }: AuthFormProps) {
  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        {subtitle && <p className="mt-1.5 text-muted break-words">{subtitle}</p>}
      </div>
      {children}
      <Button type="submit" busy={busy} className="w-full">{submitLabel}</Button>
      {footer && <div className="flex flex-wrap items-center justify-between gap-x-4">{footer}</div>}
    </form>
  );
}

export function BackToSignIn({ onOpen, disabled }: { onOpen: () => void; disabled?: boolean }) {
  const { t } = useI18n();
  return (
    <Button variant="quiet" className="-ms-2.5" disabled={disabled} onClick={onOpen}>
      {t.auth.backToSignIn}
    </Button>
  );
}
