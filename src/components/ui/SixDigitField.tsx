import { FormField } from './FormField';

interface SixDigitFieldProps {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
}

/** A six-digit code. Everything else is dropped, so a pasted code with spaces still works. */
export function SixDigitField({ id, label, value, onValueChange, error }: SixDigitFieldProps) {
  return (
    <FormField
      id={id}
      label={label}
      value={value}
      onValueChange={(typed) => onValueChange(typed.replace(/\D/g, '').slice(0, 6))}
      error={error}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      dir="ltr"
      placeholder="000000"
      className="tabular-nums tracking-[0.3em] text-lg"
      required
    />
  );
}
