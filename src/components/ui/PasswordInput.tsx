import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { IconButton } from './Button';

/** A password box with a button that shows or hides what was typed. It starts hidden. */
export function PasswordInput({
  className = '', disabled, ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useI18n();
  const [isShown, setIsShown] = useState(false);
  return (
    <div className="relative">
      <input
        {...inputProps}
        disabled={disabled}
        type={isShown ? 'text' : 'password'}
        // A shown password is still a password: no corrections, and no online spelling check.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`${className} penny-password-input`}
      />
      <IconButton
        icon={isShown ? EyeOff : Eye}
        label={isShown ? t.auth.hidePassword : t.auth.showPassword}
        aria-controls={inputProps.id}
        disabled={disabled}
        // Keeps the phone keyboard open while switching.
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setIsShown(!isShown)}
        className="absolute end-0.5 top-1/2 -translate-y-1/2"
      />
    </div>
  );
}
