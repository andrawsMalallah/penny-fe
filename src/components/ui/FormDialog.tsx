import React, { useId } from 'react';
import { useI18n } from '../../i18n/useI18n';
import type { useSaving } from '../../utils/useSaving';
import { Button } from './Button';
import { ErrorAlert } from './ErrorAlert';
import { Modal } from './Modal';

interface FormDialogProps {
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md';
  saving: ReturnType<typeof useSaving>;
  submitLabel?: string;
  submitDisabled?: boolean;
  destructive?: boolean;
  onSubmit: () => void | Promise<void>;
  onClose: () => void;
  /** Loads the page behind again when the record was changed somewhere else. */
  onRefreshConflict?: () => void | Promise<void>;
  children: React.ReactNode;
}

/** A form in a dialog. Mount it only while it is open, so its fields start fresh each time. */
export function FormDialog({
  title, subtitle, size, saving, submitLabel, submitDisabled = false,
  destructive = false, onSubmit, onClose, onRefreshConflict, children,
}: FormDialogProps) {
  const { t } = useI18n();
  const formId = useId();
  return (
    <Modal
      open
      onClose={saving.busy ? () => {} : onClose}
      title={title}
      subtitle={subtitle}
      size={size}
      footer={
        <>
          <Button
            type="submit"
            form={formId}
            variant={destructive ? 'danger' : 'primary'}
            busy={saving.busy}
            disabled={submitDisabled}
          >
            {submitLabel ?? t.common.save}
          </Button>
          <Button variant="outline" disabled={saving.busy} onClick={onClose}>{t.common.cancel}</Button>
        </>
      }
    >
      <ErrorAlert
        error={saving.error}
        onRefreshConflict={
          onRefreshConflict
            ? () => {
                onClose();
                void onRefreshConflict();
              }
            : undefined
        }
      />
      <form
        id={formId}
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        {children}
      </form>
    </Modal>
  );
}
