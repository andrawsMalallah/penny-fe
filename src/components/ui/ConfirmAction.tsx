import type { ReactNode } from 'react';
import { useSaving } from '../../utils/useSaving';
import { ConfirmDialog } from './ConfirmDialog';

export interface ConfirmActionProps {
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  /** Runs after the user agrees; the dialog closes when it succeeds. */
  action: () => Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}

/** Asks before doing something and shows what went wrong. Mount it only while it is open. */
export function ConfirmAction({ action, onClose, ...dialog }: ConfirmActionProps) {
  const { busy, error, save } = useSaving();
  return (
    <ConfirmDialog
      {...dialog}
      open
      onClose={onClose}
      busy={busy}
      error={error ? (error instanceof Error ? error.message : String(error)) : null}
      onConfirm={() => save(async () => {
        await action();
        onClose();
      })}
    />
  );
}
