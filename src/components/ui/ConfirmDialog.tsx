import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  /** Leave it out when the message only explains why something is not possible. */
  onConfirm?: () => void | Promise<void>;
  title: string;
  body: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  children?: ReactNode;
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, body, confirmLabel, destructive = false, busy = false, error,
  children,
}: ConfirmDialogProps) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          {onConfirm && (
            <Button variant={destructive ? 'danger' : 'primary'} busy={busy} onClick={() => void onConfirm()}>
              {confirmLabel || t.common.confirm}
            </Button>
          )}
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {onConfirm ? t.common.cancel : t.common.close}
          </Button>
        </>
      }
    >
      <p>{body}</p>
      {children}
      {error && (
        <p role="alert" className="rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}
