import React from 'react';
import { useI18n } from '../../i18n/useI18n';

type ButtonVariant = 'primary' | 'outline' | 'danger' | 'danger-outline' | 'quiet';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: React.ComponentType<{ className?: string }>;
  /** Shows that the work is running and blocks a second press. */
  busy?: boolean;
}

export function Button({
  variant = 'primary', icon: Icon, busy = false, disabled, className = '', children, ...buttonProps
}: ButtonProps) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      {...buttonProps}
      disabled={disabled || busy}
      className={`penny-button penny-button-${variant} ${className}`}
    >
      {Icon && !busy && <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />}
      <span className="min-w-0">{busy ? t.common.loading : children}</span>
    </button>
  );
}

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ComponentType<{ className?: string }>;
  /** Names the action for screen readers and as a tooltip. */
  label: string;
}

export function IconButton({ icon: Icon, label, className = '', ...buttonProps }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...buttonProps}
      className={`penny-icon-button ${className}`}
    >
      <Icon className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}
