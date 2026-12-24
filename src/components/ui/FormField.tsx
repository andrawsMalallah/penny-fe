import React from 'react';
import { PasswordInput } from './PasswordInput';

interface FieldShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Receives the id of the hint or error, for `aria-describedby`. */
  children: (describedBy: string | undefined) => React.ReactNode;
}

/** The label, hint and error around one field, announced to screen readers. */
export function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  const message = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="penny-label">
        {label}
      </label>
      {children(message ? `${id}-message` : undefined)}
      {message && (
        <p id={`${id}-message`} className="penny-field-message" data-error={Boolean(error)}>
          {message}
        </p>
      )}
    </div>
  );
}

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  onValueChange: (value: string) => void;
}

export function FormField({
  id, label, hint, error, onValueChange, className = '', ...inputProps
}: FormFieldProps) {
  const Input = inputProps.type === 'password' ? PasswordInput : 'input';
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {(describedBy) => (
        <Input
          {...inputProps}
          id={id}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => onValueChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`penny-field ${className}`}
        />
      )}
    </FieldShell>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  choices: Array<{ value: string; label: string }>;
}

/** A labelled list of a few fixed choices. */
export function SelectField({ id, label, value, onValueChange, choices }: SelectFieldProps) {
  return (
    <FieldShell id={id} label={label}>
      {() => (
        <select
          id={id}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          className="penny-field"
        >
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>{choice.label}</option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
