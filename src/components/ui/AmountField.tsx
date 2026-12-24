import React, { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { caretAfterDigits, groupedAmount, pastedAmount, typedAmount } from '../../utils/amountInput';
import { FieldShell } from './FormField';

interface AmountFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  id: string;
  label: string;
  /** Plain decimal text without separators, as the server expects it. */
  value: string;
  onValueChange: (value: string) => void;
  maxDecimals?: number;
  hint?: string;
  error?: string;
  /** A small control in the same row, such as the currency choice. */
  beside?: React.ReactNode;
}

/** An amount shown with thousands separators and kept as exact decimal text. */
export function AmountField({
  id, label, value, onValueChange, maxDecimals = 2, hint, error, beside,
  className = '', ...inputProps
}: AmountFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const caretDigits = useRef<number | null>(null);
  // Keeps a just typed decimal point, which is not part of the amount yet.
  const [draft, setDraft] = useState(value);
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const withoutOpenPoint = (amount: string) => amount.replace(/\.$/, '');
  const shown = withoutOpenPoint(draft) === value ? draft : value;

  useLayoutEffect(() => {
    if (caretDigits.current === null || !inputRef.current) return;
    const caret = caretAfterDigits(inputRef.current.value, caretDigits.current);
    inputRef.current.setSelectionRange(caret, caret);
    caretDigits.current = null;
  });

  const accept = (amount: string, digitsBeforeCaret: number) => {
    caretDigits.current = digitsBeforeCaret;
    setDraft(amount);
    onValueChange(withoutOpenPoint(amount));
  };

  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      {(describedBy) => (
        <div className="flex items-center gap-2.5">
          <input
            {...inputProps}
            ref={inputRef}
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            dir="ltr"
            value={groupedAmount(shown)}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            onChange={(event) => {
              const amount = typedAmount(event.target.value, maxDecimals);
              const caret = event.target.selectionStart ?? event.target.value.length;
              const digits = event.target.value.slice(0, caret).replace(/[,٬\s]/g, '').length;
              if (amount === null) {
                caretDigits.current = Math.max(0, digits - 1);
                // The amount stays the same, so only this puts the caret back.
                redraw();
                return;
              }
              const droppedZeros = event.target.value.replace(/[,٬\s]/g, '').length - amount.length;
              accept(amount, Math.max(0, digits - Math.max(0, droppedZeros)));
            }}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData('text');
              const { selectionStart, selectionEnd, value: current } = event.currentTarget;
              const replacesAll = selectionStart === 0 && selectionEnd === current.length;
              if (!replacesAll && /^\d+$/.test(pasted.trim())) return;
              event.preventDefault();
              const amount = replacesAll ? pastedAmount(pasted, maxDecimals) : null;
              if (amount) accept(amount, amount.length);
            }}
            onBlur={(event) => {
              setDraft(withoutOpenPoint(shown));
              inputProps.onBlur?.(event);
            }}
            className={`penny-field tabular-nums min-w-0 ${className}`}
          />
          {beside}
        </div>
      )}
    </FieldShell>
  );
}
