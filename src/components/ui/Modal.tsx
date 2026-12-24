import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useNotice } from '../../context/NoticeContext';
import { useI18n } from '../../i18n/useI18n';
import { IconButton } from './Button';
import { dialogHistory } from './dialogHistory';
import { useDialogFocus } from './useDialogFocus';

interface ModalProps {
  open: boolean;
  /** Called by X, Back, Escape and a tap outside. What was typed is not kept. */
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md';
  children: React.ReactNode;
  /** The dialog's buttons, main one first. They begin at the start side of the language. */
  footer?: React.ReactNode;
  /** For a dialog that stays open after an action, so that its notice is not covered. */
  showsNotice?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
};

export function Modal({
  open, onClose, title, subtitle, size = 'md', children, footer, showsNotice = false,
}: ModalProps) {
  const { t } = useI18n();
  const headingId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dialogRef = useDialogFocus(open, onClose);
  const { showInDialog } = useNotice();

  // Before the screen is drawn, so that the notice does not jump behind the dialog first.
  useLayoutEffect(() => {
    if (!open || !showsNotice || !dialogRef.current) return;
    return showInDialog(dialogRef.current);
  }, [open, showsNotice, showInDialog, dialogRef]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeHistoryEntry = dialogHistory.opened(() => onCloseRef.current());
    return () => {
      document.body.style.overflow = previousOverflow;
      closeHistoryEntry();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="penny-modal-overlay fixed inset-0 z-50 flex items-center justify-center md:items-start"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="fixed inset-0" aria-hidden="true" onClick={onClose} />
      <div
        className={`penny-dialog relative z-10 w-full ${SIZE_CLASSES[size]} flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3 ps-5 pe-3 pt-3 pb-1">
          <div className="min-w-0 pt-2">
            <h2 id={headingId} className="text-xl font-bold leading-snug break-words">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <IconButton icon={X} label={t.common.close} onClick={onClose} />
        </div>

        <div className="penny-dialog-body flex-1 overflow-y-auto px-5 pt-3 pb-5 space-y-5">
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-line flex flex-wrap items-center gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
